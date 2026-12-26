'use strict';
const http = require('node:http');
const crypto = require('node:crypto');

const CODE_LENGTH = 8;
const TTL = 4 * 60 * 60 * 1000;
const MAX_ROOMS = 100;
const MAX_PARTICIPANTS = 20;
const token = () => crypto.randomBytes(32).toString('base64url');
const id = () => crypto.randomBytes(12).toString('base64url');
const clock = () => Date.now();
function fail(status, message) { throw Object.assign(new Error(message), { status }); }
function code() { return crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, CODE_LENGTH); }
function validateName(value) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > 40) fail(400, 'Invalid name');
  return value.trim();
}
function validateMediaId(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_-]{1,80}$/.test(value)) fail(400, 'Media ID must be an opaque identifier, not a URL');
  return value;
}
async function readJSON(req) {
  if (req.headers['content-type']?.split(';')[0].trim() !== 'application/json') fail(415, 'JSON required');
  let text = '', length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > 4096) fail(413, 'Request too large');
    text += chunk;
  }
  try { const result = JSON.parse(text); if (!result || typeof result !== 'object' || Array.isArray(result)) throw Error(); return result; }
  catch { fail(400, 'Invalid JSON object'); }
}
function playbackNow(room, now = clock()) {
  return { mediaId: room.playback.mediaId, positionMs: Math.round(room.playback.positionMs + (room.playback.playing ? Math.max(0, now - room.playback.updatedAt) : 0)), playing: room.playback.playing, serverTimeMs: now, revision: room.playback.revision };
}
function publicState(room) {
  const result = { roomCode: room.code, hostId: room.hostId, participants: [...room.members.values()].filter(m => m.approved).map(m => ({ id: m.id, name: m.name })), playback: playbackNow(room) };
  return result;
}
function createServer() {
  const rooms = new Map();
  function prune() {
    for (const [c, room] of rooms) if (clock() - room.lastActive > TTL) rooms.delete(c);
  }
  function getRoom(c) { const r = rooms.get(c); if (!r) fail(404, 'Room not found'); return r; }
  function auth(req, room, host = false) {
    const supplied = req.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]{43})$/)?.[1];
    const member = supplied && [...room.members.values()].find(m => m.token === supplied);
    if (!member) fail(401, 'Valid session token required');
    if (host && member.id !== room.hostId) fail(403, 'Only host can do this');
    room.lastActive = clock();
    return member;
  }
  function reply(res, status, payload) {
    const value = JSON.stringify(payload);
    res.writeHead(status, {'Content-Type':'application/json; charset=utf-8', 'Content-Length':Buffer.byteLength(value), 'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'});
    res.end(value);
  }
  return http.createServer(async (req, res) => {
    try {
      prune();
      const parts = new URL(req.url, 'http://127.0.0.1').pathname.split('/').filter(Boolean);
      if (parts.length === 1 && parts[0] === 'health' && req.method === 'GET') return reply(res, 200, {ok:true});
      if (parts[0] !== 'rooms') fail(404, 'Not found');
      if (parts.length === 1 && req.method === 'POST') {
        if (rooms.size >= MAX_ROOMS) fail(503, 'Room limit reached');
        const body = await readJSON(req);
        const name = validateName(body.name);
        const mediaId = validateMediaId(body.mediaId);
        let roomCode; do { roomCode = code(); } while (rooms.has(roomCode));
        const host = {id:id(), token:token(), name, approved:true};
        const now = clock();
        const room = {code:roomCode, hostId:host.id, members:new Map([[host.id, host]]), playback:{mediaId, positionMs:0, playing:false, updatedAt:now, revision:0}, lastActive:now};
        rooms.set(roomCode, room);
        return reply(res, 201, {roomCode, userId:host.id, token:host.token, state:publicState(room)});
      }
      if (!/^[A-F0-9]{8}$/.test(parts[1] || '')) fail(404, 'Room not found');
      const room = getRoom(parts[1]);
      const action = parts[2];
      if (parts.length !== 3) fail(404, 'Not found');
      if (action === 'join' && req.method === 'POST') {
        const body = await readJSON(req);
        if (room.members.size >= MAX_PARTICIPANTS) fail(409, 'Room is full');
        const guest = {id:id(), token:token(), name:validateName(body.name), approved:false};
        room.members.set(guest.id, guest);
        return reply(res, 202, {roomCode:room.code, userId:guest.id, token:guest.token, pending:true});
      }
      if (action === 'pending' && req.method === 'GET') {
        auth(req, room, true);
        return reply(res, 200, {requests:[...room.members.values()].filter(m=>!m.approved).map(m=>({id:m.id,name:m.name}))});
      }
      if (action === 'approve' && req.method === 'POST') {
        auth(req, room, true);
        const body = await readJSON(req);
        const candidate = room.members.get(body.userId);
        if (!candidate) fail(404, 'Participant not found');
        candidate.approved = true;
        return reply(res, 200, {approved:true});
      }
      if (action === 'reject' && req.method === 'POST') {
        auth(req, room, true);
        const body = await readJSON(req);
        if (body.userId === room.hostId || !room.members.has(body.userId)) fail(400, 'Invalid participant');
        room.members.delete(body.userId);
        return reply(res, 200, {removed:true});
      }
      if (action === 'state' && req.method === 'GET') {
        const member = auth(req, room);
        if (!member.approved) return reply(res, 202, {pending:true, serverTimeMs:clock()});
        return reply(res, 200, publicState(room));
      }
      if (action === 'playback' && req.method === 'POST') {
        auth(req, room, true);
        const body = await readJSON(req);
        const now = clock();
        const prior = playbackNow(room, now);
        let playing = prior.playing, pos = prior.positionMs, mediaId = prior.mediaId;
        switch (body.action) {
          case 'play': playing = true; break;
          case 'pause': playing = false; break;
          case 'seek':
            if (!Number.isSafeInteger(body.positionMs) || body.positionMs < 0 || body.positionMs > 86400000) fail(400, 'Invalid seek position');
            pos = body.positionMs;
            break;
          case 'change_media': mediaId = validateMediaId(body.mediaId); pos = 0; playing = false; break;
          default: fail(400, 'Unsupported action');
        }
        room.playback = {mediaId, positionMs:pos, playing, updatedAt:now, revision:prior.revision+1};
        return reply(res, 200, publicState(room));
      }
      if (action === 'leave' && req.method === 'POST') {
        const member = auth(req, room);
        if (member.id === room.hostId) rooms.delete(room.code); else room.members.delete(member.id);
        return reply(res, 200, {left:true});
      }
      fail(404, 'Not found');
    } catch (error) {
      reply(res, error.status || 500, {error:error.status ? error.message : 'Internal error'});
    }
  });
}
module.exports = { createServer };
if (require.main === module) {
  const port = Number(process.env.PORT || '8787');
  createServer().listen(port, '127.0.0.1', () => console.log('Group Enjoy local prototype listening on 127.0.0.1:' + port));
}
