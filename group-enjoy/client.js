'use strict';
// Local prototype protocol client; no video URL, cookies, DRM tokens or media data exchanged.
class GroupEnjoyClient {
  constructor(baseURL) { this.baseURL = baseURL; this.roomCode = null; this.userId = null; this.token = null; this.offsetMs = 0; }
  async request(path, method = 'GET', body, auth = true) {
    const start = Date.now();
    const headers = {};
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (auth && this.token) headers.Authorization = 'Bearer ' + this.token;
    const response = await fetch(this.baseURL + path, {method, headers, ...(body !== undefined ? {body:JSON.stringify(body)} : {})});
    const data = await response.json();
    const end = Date.now();
    const time = data.playback?.serverTimeMs ?? data.state?.playback?.serverTimeMs ?? data.serverTimeMs;
    if (Number.isFinite(time)) this.offsetMs = time - (start + end) / 2;
    return {status:response.status,data};
  }
  async create(name, mediaId) { const r = await this.request('/rooms','POST',{name,mediaId},false); if (r.status===201) this.session(r.data); return r; }
  async join(roomCode,name) { const r = await this.request('/rooms/'+roomCode+'/join','POST',{name},false); if (r.status===202) this.session(r.data); return r; }
  session(data) { this.roomCode=data.roomCode; this.userId=data.userId; this.token=data.token; }
  room(action,method='GET',body) { return this.request('/rooms/'+this.roomCode+'/'+action,method,body); }
  state() { return this.room('state'); }
  pending() { return this.room('pending'); }
  approve(userId) { return this.room('approve','POST',{userId}); }
  playback(action,fields={}) { return this.room('playback','POST',{action,...fields}); }
  leave() { return this.room('leave','POST'); }
  expectedPosition(state, localTime = Date.now()) {
    const p=state.playback;
    return Math.max(0, p.positionMs + (p.playing ? Math.max(0,localTime + this.offsetMs - p.serverTimeMs) : 0));
  }
  // Pure adapter guidance: use on material authorized for this device after local player readiness.
  adjustment(state, localPositionMs) {
    const target=this.expectedPosition(state);
    const delta=target-localPositionMs;
    return {playing:state.playback.playing, targetPositionMs:target, seek:Math.abs(delta)>1500};
  }
}
module.exports={GroupEnjoyClient};
