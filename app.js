const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const shuffleIconSvg = smart => smart
  ? `<svg class="shuffle-icon smart" viewBox="0 0 24 24" aria-hidden="true"><path class="shuffle-sparkle" d="M6.2 1.6C6.5 4.4 7.8 5.7 10.6 6C7.8 6.3 6.5 7.6 6.2 10.4C5.9 7.6 4.6 6.3 1.8 6C4.6 5.7 5.9 4.4 6.2 1.6Z"></path><path d="M5.5 18.2c2.2 0 3.7-1.2 5.3-3.6l2.4-3.6c1.5-2.3 3-3.5 5.1-3.5H20.5M17.5 4.5 20.8 7.5 17.5 10.5M12.8 14.1c1.4 2.1 2.9 3.4 5.3 3.4H20.5M17.5 14.5 20.8 17.5 17.5 20.5"></path></svg>`
  : `<svg class="shuffle-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h2.4c2.1 0 3.7 1.1 5 3.1l.4.6M13.2 13.3l.4.6c1.3 2 2.9 3.1 5 3.1H21M18 14l3 3-3 3M3 17h2.4c2.1 0 3.7-1.1 5-3.1l3.2-4.8C14.9 7.1 16.5 6 18.6 6H21M18 3l3 3-3 3"></path></svg>`;
const repeatIconSvg = mode => `<svg class="repeat-icon${mode===1?' repeat-one-mode':mode===2?' repeat-all-mode':''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M16.8 3.4 20 6.5l-3.2 3.1M4 10.6V9.2A2.7 2.7 0 0 1 6.7 6.5H20M7.2 20.6 4 17.5l3.2-3.1M20 13.4v1.4a2.7 2.7 0 0 1-2.7 2.7H4"></path>${mode===1?'<path class="repeat-one-glyph" d="M10.8 10.7 12.3 9.4v5.3"></path>':''}</svg>`;
window.stevsShuffleIconSvg = shuffleIconSvg;
window.stevsRepeatIconSvg = repeatIconSvg;
const downloadIconSvg = '<svg class="download-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 6.5v8.3m-3.2-3.2 3.2 3.2 3.2-3.2"></path></svg>';
const addToPlaylistIconSvg = '<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h11M4 11h11M4 16h7M18 13v8m-4-4h8"></path></svg>';
const trackHeartIconSvg = '<svg class="action-icon heart-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 8.8c0 5.2-8.8 10.4-8.8 10.4S3.2 14 3.2 8.8a4.4 4.4 0 0 1 8.8-.2 4.4 4.4 0 0 1 8.8.2Z"></path></svg>';
const trackActionIcons = {playlist:addToPlaylistIconSvg,favorite:trackHeartIconSvg,favoriteActive:trackHeartIconSvg.replace('class="action-icon heart-icon"','class="action-icon heart-icon is-filled"'),hide:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"></path><path d="m3 3 18 18"></path></svg>',show:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"></path><circle cx="12" cy="12" r="2.5"></circle></svg>',menu:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.2"></circle><circle cx="12" cy="12" r="1.2"></circle><circle cx="19" cy="12" r="1.2"></circle></svg>',queue:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h11M4 11h11M4 16h7M18 14v7m-3.5-3.5h7"></path></svg>',offline:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-4-4 4 4 4-4M5 19h14"></path></svg>',download:downloadIconSvg,artist:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.2"></circle><path d="M5 20a7 7 0 0 1 14 0"></path></svg>',album:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="3.5" width="14" height="17" rx="1.8"></rect><path d="M8 7h8M8 10.5h8M8 14h5"></path></svg>',details:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 11v5m0-8h.01"></path></svg>',share:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5h5v5M19 5l-9 9"></path><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"></path></svg>'};
const art = [
  ['#292b30','#bec0c5','◉'],['#38363a','#d5d4d8','◌'],['#454545','#f0f0ef','◒'],['#272b30','#aeb2ba','⌁'],['#484641','#ddd9cf','✳'],['#292d34','#b8bec7','▥'],['#3c383a','#d2c9cb','◍'],['#2b302e','#b7c0bb','☾']
];
const artistCatalogInputs=[
  ...(Array.isArray(window.BONES_IMPORTED_TRACKS)?window.BONES_IMPORTED_TRACKS:[]),
  ...(Array.isArray(window.STEVSMEDIA_ARTIST_CATALOGS)?window.STEVSMEDIA_ARTIST_CATALOGS.flat():[])
];
const importedTracks=artistCatalogInputs.map(t=>{
  const alb=String(t.album||t.title).trim();
  const primaryArtist=String(t.artist||'BONES').split(/,\s*/)[0].trim().toLowerCase().replace(/[^a-z0-9]+/g,'-')||'artist';
  const relKey=t.releaseKey||`${primaryArtist}-alb:${alb.toLowerCase()}`;
  return {
    ...t,
    creators:Array.isArray(t.creators)&&t.creators.length?t.creators:String(t.artist||'').split(/,\s*/).map(s=>s.trim()).filter(Boolean),
    album:alb,
    releaseTitle:alb,
    releaseKey:relKey,
    versionLabel:t.versionLabel||'Original',
    nativeRate:1,
    playbackRate:1,
    skipAutoVersions:true,
    src:t.src||`./assets/audio/${String(t.file||'').split('/').map(encodeURIComponent).join('/')}`,
    cover:t.cover||'./assets/artists/bones-avatar.jpg',
    rightsType:t.rightsType||'protected',
    style:t.style||'Cloud Rap / TeamSESH'
  };
});
const versionProfiles=[
  {slug:'original',label:'Original',targetRate:1,suffix:''},
  {slug:'sped-up',label:'Sped Up',targetRate:1.18,suffix:' (Sped Up)'},
  {slug:'slowed',label:'Slowed',targetRate:0.86,suffix:' (Slowed)'},
  {slug:'super-slowed',label:'Super Slowed',targetRate:0.76,suffix:' (Super Slowed)'},
  {slug:'ultra-slowed',label:'Ultra Slowed',targetRate:0.66,suffix:' (Ultra Slowed)'}
];
const releaseVersionTracks=importedTracks.filter(base=>!base.skipAutoVersions).flatMap(base=>{
  const cleanTitle=String(base.title||'').replace(/\s*\((?:Speed Up|Sped Up|Super Slowed|Ultra Slowed|Slowed)\)\s*/gi,'').trim();
  const baseNativeRate=base.nativeRate||1;
  return versionProfiles.filter(vp=>vp.label!==base.versionLabel).map(vp=>{
    const relRate=Number((vp.targetRate/baseNativeRate).toFixed(4));
    return {
      ...base,
      id:`${base.id}--${vp.slug}`,
      baseTrackId:base.id,
      title:`${cleanTitle}${vp.suffix}`,
      versionLabel:vp.label,
      playbackRate:relRate,
      duration:Math.max(15,Math.round((base.duration||100)/relRate)),
      isGeneratedVersion:true
    };
  });
});
function allReleaseTracks(trackOrId){
  const seed=typeof trackOrId==='string'?trackById(trackOrId):trackOrId;
  if(!seed)return[];
  const key=seed.releaseKey||String(seed.album||seed.title||'').replace(/\s*\((?:Versions|Speed Up|Sped Up|Super Slowed|Ultra Slowed|Slowed)\)\s*/gi,'').trim().toLowerCase();
  if(seed.skipAutoVersions){
    return [...importedTracks,...state.tracks]
      .filter(x=>(x.releaseKey||String(x.album||x.title||'').trim().toLowerCase())===key)
      .sort((a,b)=>(a.catalogRank||999)-(b.catalogRank||999));
  }
  const order=new Map(versionProfiles.map((v,i)=>[v.label,i]));
  const pool=[...importedTracks,...releaseVersionTracks,...state.tracks].filter(x=>{
    const xKey=x.releaseKey||String(x.album||x.title||'').replace(/\s*\((?:Versions|Speed Up|Sped Up|Super Slowed|Ultra Slowed|Slowed)\)\s*/gi,'').trim().toLowerCase();
    return xKey===key;
  });
  const byVersion=new Map();
  for(const item of pool){const lbl=item.versionLabel||'Original';if(!byVersion.has(lbl)||!item.isGeneratedVersion)byVersion.set(lbl,item);}
  return [...byVersion.values()].sort((a,b)=>(order.get(a.versionLabel)||0)-(order.get(b.versionLabel)||0));
}
const playIconSvg='<svg class="play-glyph-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 5.2v13.6L19 12 7.5 5.2Z"></path></svg>';
const pauseIconSvg='<svg class="pause-glyph-svg" viewBox="0 0 24 24" aria-hidden="true"><rect x="6.5" y="5" width="3.8" height="14" rx="1"></rect><rect x="13.7" y="5" width="3.8" height="14" rx="1"></rect></svg>';
function syncMainPlayBtn(playing){const btn=$('#playBtn');if(!btn)return;btn.innerHTML=playing?pauseIconSvg:playIconSvg;btn.setAttribute('aria-label',playing?'Пауза':'Воспроизвести');btn.title=playing?'Пауза':'Воспроизвести';btn.classList.toggle('is-playing',Boolean(playing));}
function syncPlayerFavoriteBtn(isSaved){const btn=$('#playerFavorite');if(!btn)return;const saved=Boolean(isSaved);btn.classList.toggle('favorited',saved);btn.setAttribute('aria-pressed',String(saved));btn.setAttribute('aria-label',saved?'Убрать из любимых':'Добавить в любимые');btn.title=saved?'Убрать из любимых':'Добавить в любимые';btn.innerHTML=saved?'<svg class="player-save-svg is-saved" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"></circle><path d="M8.2 12.4 10.9 15.1 16.2 9.4" fill="none" stroke="#090a0e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>':'<svg class="player-save-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2"></circle><path d="M12 8v8M8 12h8"></path></svg>';}
const authorPlaylists=[...new Set(importedTracks.flatMap(t=>t.creators))].map((name,i)=>({id:`author-${name.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`,name,subtitle:`${importedTracks.filter(t=>t.creators.includes(name)).length} трека · твоя музыка`,art:i%art.length,trackIds:importedTracks.filter(t=>t.creators.includes(name)).map(t=>t.id),featured:true}));
const stateKey='stevsmedia-state-v1';
let state={tracks:[],playlists:[],favorites:[],activeFilter:'favorite'};
try { state={...state,...JSON.parse(localStorage.getItem(stateKey)||localStorage.getItem('volna-state-v1')||'{}')}; } catch {}
state.activeFilter='favorite';
let cloudSession=null,cloudUser=null,cloudSaveTimer=null,accountMode='signin',accountMessage='';
const cloudConfig=window.STEVSMEDIA_CONFIG||{};
const cloudBase=String(cloudConfig.supabaseUrl||'').replace(/\/$/,'');
const cloudKey=cloudConfig.supabaseAnonKey||'';
const cloudConfigured=Boolean(cloudBase&&cloudKey);
const removedDemoIds=new Set(['stevsmedia-night-drive','stevsmedia-focus-flow','stevsmedia-silver-pulse']);
const isRemovedBuiltinId=id=>removedDemoIds.has(id)||/^bones-/.test(String(id||''))||/^import-/.test(String(id||''));
if(!Array.isArray(state.tracks))state.tracks=[];if(!Array.isArray(state.favorites))state.favorites=[];if(!Array.isArray(state.playlists))state.playlists=[];
const oldMusicState=JSON.stringify({tracks:state.tracks,favorites:state.favorites,playlists:state.playlists});
state.tracks=(Array.isArray(state.tracks)?state.tracks:[]).filter(track=>!isRemovedBuiltinId(track?.id)&&!String(track?.artist||'').split(/,\s*/).some(name=>name.trim().toUpperCase()==='BONES'));
state.favorites=state.favorites.filter(id=>!isRemovedBuiltinId(id));
const CLOUD_SYNC_META_ID='__stevsmedia_sync_meta_v1__';
state.playlists=state.playlists.filter(p=>{if(!p||typeof p!=='object'||typeof p.id!=='string'||p.id===CLOUD_SYNC_META_ID||p.kind==='__sync_meta__'||p.id==='playlist-bones-teamsesh'||p.id==='playlist-montagem-curated'||p.spotifyId||/open\.spotify\.com/i.test(p.url||''))return false;const ids=Array.isArray(p.trackIds)?p.trackIds:[],name=String(p.name||'').trim();return !(ids.length===0&&/^\p{L}$/u.test(name));}).map(p=>({...p,trackIds:(Array.isArray(p.trackIds)?p.trackIds:[]).filter(id=>!isRemovedBuiltinId(id))}));
if(Array.isArray(state.recent))state.recent=state.recent.filter(id=>!isRemovedBuiltinId(id));
for(const key of ['stevsmedia-recent-v1','stevsmedia-recently-played-v1']){try{const ids=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(ids))localStorage.setItem(key,JSON.stringify(ids.filter(id=>!isRemovedBuiltinId(id))));}catch{}}
try{const savedCur=localStorage.getItem('stevsmedia-current-track-v1');if(savedCur&&isRemovedBuiltinId(savedCur))localStorage.removeItem('stevsmedia-current-track-v1');}catch{}
if(oldMusicState!==JSON.stringify({tracks:state.tracks,favorites:state.favorites,playlists:state.playlists}))save();
let openPlaylistId=null, openPlaylistSnapshot=null, openAlbumTrackId=null, openArtistName=null, openArtistGlobalId=null, activeTrackId=null, activeContextKey='', queue=[], queueBase=[], queueIndex=-1, queuePlaylistId=null, queueSourceLabel='', manualQueueIds=[], toastTimer, repeatMode=Math.max(0,Math.min(2,Number(localStorage.getItem('stevsmedia-repeat-mode-v1')||0)||0)), audioContext=null, analyser=null, mediaSourceNode=null, visualizerFrame=0, shuffleMode=Math.max(0,Math.min(2,localStorage.getItem('stevsmedia-shuffle-mode-v1')!==null?Number(localStorage.getItem('stevsmedia-shuffle-mode-v1')):(localStorage.getItem('stevsmedia-shuffle-v1')==='true'?1:0)))||0, shuffled=shuffleMode>0, pageStack=['home'], pagePosition=0, trackToAdd=null, rightsTrackId=null, activeLibraryStyle='all', libraryTab='all', librarySort='recent', libraryView=localStorage.getItem('stevsmedia-library-view-v1')||'list', libraryQuery='', favoriteSort='added', favoriteView='list', homeFilter='all', snippetSession=null, snippetIndex=0, snippetStart=0, snippetEnd=0, snippetLastWheel=0;
function getReleaseContextKey(track){
  if(!track)return '';
  return `release:${String(track.releaseKey||track.releaseTitle||track.album||track.id).toLowerCase()}`;
}
function isContextActive(contextKey,tracks=[]){
  if(!activeTrackId||!audio.src)return false;
  if(contextKey&&activeContextKey)return activeContextKey===contextKey;
  if(contextKey&&contextKey.startsWith('playlist:')&&queuePlaylistId)return `playlist:${queuePlaylistId}`===contextKey;
  return Array.isArray(tracks)&&tracks.some(t=>t&&t.id===activeTrackId);
}
function isContextLive(contextKey,tracks=[]){
  return !audio.paused&&isContextActive(contextKey,tracks);
}
function toggleContextPlayback(tracks=[],options={}){
  const list=Array.isArray(tracks)?tracks.filter(Boolean):[];
  if(!list.length)return false;
  if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({track:list[0],artist:options.artist,action:'play'}))return false;
  if(isContextActive(options.contextKey,list)){
    if(window.playbackSyncService?.isRemoteControlling?.()){
      window.playbackSyncService.sendRemoteCommand('toggle');
      return true;
    }
    if(audio.paused){
      const cur=trackById(activeTrackId);
      if(!isAppOnline()&&cur&&!isTrackAvailableOffline(cur)){
        toast(`Нет интернета. Скачай «${cur.title}» заранее для офлайн-прослушивания.`);
        return false;
      }
      window.playbackSyncService?.claimLocalPlayback?.();
      audio.play().catch(()=>toast('Не удалось продолжить воспроизведение.'));
    }else{
      audio.pause();
    }
    return true;
  }
  playTrack(list[0].id,list,false,options);
  return true;
}
function syncContextBtnState(btn,live,playLabel='Воспроизвести',isTextGlyph=false){
  if(!btn)return;
  if(isTextGlyph)btn.textContent=live?'Ⅱ':'▶';
  else btn.innerHTML=live?pauseIconSvg:playIconSvg;
  btn.classList.toggle('is-playing-ctx',Boolean(live));
  btn.setAttribute('aria-label',live?'Пауза':playLabel);
  const card=btn.closest('.quick-card,.quick-access-card,.home-media-card,.home-artist-card,.discovery-album,.vibe-station-card');
  if(card)card.classList.toggle('is-playing-ctx',Boolean(live));
}
function syncAllContextPlayButtons(){
  const favTracks=state.favorites.map(trackById).filter(Boolean);
  const favVisible=typeof getVisibleFavoriteTracks==='function'?getVisibleFavoriteTracks():favTracks;
  const favLive=isContextLive('favorites',favVisible);
  const favBtn=$('#playFavorites');
  if(favBtn){
    favBtn.innerHTML=favLive?pauseIconSvg:playIconSvg;
    favBtn.classList.toggle('is-playing-ctx',favLive);
    favBtn.setAttribute('aria-label',favLive?'Пауза любимых треков':'Слушать любимые треки');
    favBtn.title=favLive?'Пауза':'Слушать выбранные треки';
  }
  if(openPlaylistId){
    const pl=playlistById(openPlaylistId);
    const plTracks=(pl?.trackIds||[]).map(trackById).filter(t=>t&&!isTrackHidden(pl.id,t.id));
    syncContextBtnState($('#detailPlay'),isContextLive(`playlist:${openPlaylistId}`,plTracks),'Слушать');
  }
  if(openAlbumTrackId){
    const at=trackById(openAlbumTrackId);
    if(at)syncContextBtnState($('#albumPlay'),isContextLive(getReleaseContextKey(at),allReleaseTracks(at)),'Слушать релиз');
  }
  if(openArtistName){
    const nm=openArtistName.toLowerCase();
    const aTracks=allTracks().filter(t=>String(t.artist||'').split(/,\s*/).some(a=>a.trim().toLowerCase()===nm));
    syncContextBtnState($('#artistPlay'),isContextLive(`artist:${nm}`,aTracks),'Слушать исполнителя');
  }
  $$('[data-play-card]').forEach(btn=>{
    const id=btn.dataset.playCard;
    if(id==='for-you-favorites'){
      syncContextBtnState(btn,isContextLive('favorites',favTracks),'Воспроизвести Любимые треки');
    }else{
      const pl=playlistById(id);
      const tracks=(pl?.trackIds||[]).map(trackById).filter(t=>t&&(!pl?.synthetic||!isTrackHidden(pl.id,t.id)));
      syncContextBtnState(btn,isContextLive(`playlist:${id}`,tracks),`Воспроизвести ${pl?.name||'плейлист'}`);
    }
  });
  $$('[data-quick-favorites]').forEach(btn=>syncContextBtnState(btn,favLive,'Слушать любимые треки'));
  $$('[data-play-user-playlist]').forEach(btn=>{
    const id=btn.dataset.playUserPlaylist;
    const pl=playlistById(id);
    const tracks=(pl?.trackIds||[]).map(trackById).filter(t=>t&&!isTrackHidden(id,t.id));
    syncContextBtnState(btn,isContextLive(`playlist:${id}`,tracks),`Слушать ${pl?.name||'плейлист'}`);
  });
  $$('[data-home-artist-play]').forEach(btn=>{
    const nm=String(btn.dataset.homeArtistPlay||'').trim();
    const aTracks=allTracks().filter(t=>String(t.artist||'').split(/,\s*/).some(a=>a.trim().toLowerCase()===nm.toLowerCase()));
    syncContextBtnState(btn,isContextLive(`artist:${nm.toLowerCase()}`,aTracks),`Слушать ${nm}`);
  });
  $$('[data-home-release-play],[data-play-artist-release],[data-play-album]').forEach(btn=>{
    const tid=btn.dataset.homeReleasePlay||btn.dataset.playArtistRelease||btn.dataset.playAlbum;
    const seed=trackById(tid);
    if(seed)syncContextBtnState(btn,isContextLive(getReleaseContextKey(seed),allReleaseTracks(seed)),`Слушать ${seed.releaseTitle||seed.album||seed.title}`);
  });
  $$('[data-play-station]').forEach(btn=>{
    const sid=btn.dataset.playStation;
    const st=HOME_VIBE_STATIONS.find(x=>x.id===sid);
    if(st)syncContextBtnState(btn,isContextLive(`playlist:station:${sid}`,getVibeStationTracks(st)),`Слушать ${st.title}`);
  });
  $$('[data-home-track]').forEach(btn=>{
    const tid=btn.dataset.homeTrack;
    const live=!audio.paused&&activeTrackId===tid;
    syncContextBtnState(btn,live,'Воспроизвести трек');
  });
  const weeklyCardPlay=$('#weeklyCardPlay');
  if(weeklyCardPlay){
    const wPl=buildWeeklyDiscoveriesPlaylist();
    const wTracks=wPl.trackIds.map(trackById).filter(Boolean);
    const wLive=isContextLive(`playlist:${weeklyDiscoveriesId}`,wTracks);
    weeklyCardPlay.textContent=wLive?'Ⅱ Пауза':'▶ Слушать';
  }
  $$('#playlistNav .library-row-play').forEach(btn=>{
    const rowBtn=btn.closest('button');
    if(!rowBtn)return;
    let live=false;
    if(rowBtn.dataset.sideAction==='favorite'){
      live=isContextLive('favorites',favTracks);
    }else if(rowBtn.dataset.pl){
      const id=rowBtn.dataset.pl;
      const pl=playlistById(id);
      const tracks=(pl?.trackIds||[]).map(trackById).filter(t=>t&&!isTrackHidden(id,t.id));
      live=isContextLive(`playlist:${id}`,tracks);
    }else if(rowBtn.dataset.sideRelease){
      const rel=trackById(rowBtn.dataset.sideRelease);
      if(rel)live=isContextLive(getReleaseContextKey(rel),allReleaseTracks(rel));
    }else if(rowBtn.dataset.sideArtist){
      const nm=rowBtn.dataset.sideArtist.toLowerCase();
      const aTracks=allTracks().filter(t=>String(t.artist||'').split(/,\s*/).some(a=>a.trim().toLowerCase()===nm));
      live=isContextLive(`artist:${nm}`,aTracks);
    }
    btn.textContent=live?'Ⅱ':'▶';
    rowBtn.classList.toggle('is-playing-ctx',live);
  });
}
let audio=$('#audioPlayer');
const panelSizes={library:316,nowPlaying:312};
try{const saved=JSON.parse(localStorage.getItem('stevsmedia-panel-sizes-v1')||'{}');if(Number.isFinite(saved.library))panelSizes.library=Math.max(236,Math.round(saved.library)===284?316:saved.library);if(Number.isFinite(saved.nowPlaying))panelSizes.nowPlaying=saved.nowPlaying;}catch{}
const layoutPrefsKey='stevsmedia-layout-v1';let layoutPrefs={};try{layoutPrefs=JSON.parse(localStorage.getItem(layoutPrefsKey)||'{}');}catch{}
const isDesktopElectronApp=Boolean(window.stevsmediaDesktop)||/\bElectron\b/i.test(navigator.userAgent||'')||location.protocol==='file:';
const isStandaloneMobileApp=Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches||window.matchMedia?.('(display-mode: minimal-ui)')?.matches||window.navigator?.standalone===true||window.Capacitor||window.ReactNativeWebView||/\b(StevsMediaApp|wv)\b/i.test(navigator.userAgent||''));
if(isDesktopElectronApp){document.body.classList.add('desktop-mac','desktop-app','is-native-app');}
if(isStandaloneMobileApp){document.body.classList.add('is-mobile-pwa');}
function setSidebarCollapsed(collapsed,persist=true){document.body.classList.toggle('sidebar-collapsed',collapsed);const button=$('#sidebarCollapse');if(button){button.innerHTML=collapsed?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4v16M10 4v16M15 4v16M18.5 5.5 21 7v10l-2.5 1.5"></path></svg>':'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="17" height="16" rx="2.5"></rect><path d="M9 4v16M15 9.5 12 12l3 2.5"></path></svg>';button.title=collapsed?'Развернуть медиатеку':'Свернуть медиатеку';button.setAttribute('aria-label',button.title);button.setAttribute('aria-expanded',String(!collapsed));}if(persist){layoutPrefs.sidebarCollapsed=collapsed;localStorage.setItem(layoutPrefsKey,JSON.stringify(layoutPrefs));}}

const nowPanelExpandChevronSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5.5 8.5 12l6.5 6.5"></path></svg>';
function nowPanelToggleIconSvg(collapsed){const arrow=collapsed?'<path d="m17 9-3 3 3 3"></path>':'<path d="m12 9 3 3-3 3"></path>';return `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="17" height="16" rx="2.5"></rect><path d="M14.5 4v16"></path>${arrow}</svg>`;}
function toggleNowPanel(){const panel=$('#nowPlayingPanel');if(panel)setNowPanelCollapsed(!panel.classList.contains('collapsed'));}

function mountNowPanelRail(box){const rail=document.createElement('button');rail.type='button';rail.className='now-panel-rail-toggle';rail.id='nowPanelRailToggle';rail.setAttribute('aria-label','Развернуть панель «Сейчас играет»');rail.setAttribute('aria-expanded','false');rail.title='Развернуть панель «Сейчас играет»';rail.innerHTML=nowPanelExpandChevronSvg;rail.onclick=event=>{event.stopPropagation();setNowPanelCollapsed(false);};box.append(rail);}
function syncNowPanelHover(box,hovered=box?.matches(':hover')){if(!box)return;const isHovered=Boolean(hovered),collapsed=box.classList.contains('collapsed'),visible=isHovered&&!collapsed;box.classList.toggle('rail-hovered',isHovered&&collapsed);box.querySelectorAll('.now-panel-head-actions,#nowPanelToggle,#nowPanelShare').forEach(element=>{element.style.setProperty('opacity',visible?'1':'0','important');element.style.setProperty('visibility',visible?'visible':'hidden','important');element.style.setProperty('pointer-events',visible?'auto':'none','important');});}
function setNowPanelCollapsed(collapsed,persist=true){const box=$('#nowPlayingPanel');box?.classList.toggle('collapsed',collapsed);document.body.classList.toggle('now-panel-collapsed',collapsed);syncNowPanelHover(box,Boolean(box?.matches(':hover')));const label=collapsed?'Развернуть панель «Сейчас играет»':'Свернуть панель «Сейчас играет»';[$('#nowPanelToggle'),$('#playerNowPanelToggle')].forEach(button=>{if(!button)return;button.title=label;button.setAttribute('aria-label',label);button.setAttribute('aria-expanded',String(!collapsed));button.innerHTML=nowPanelToggleIconSvg(collapsed);});const rail=$('#nowPanelRailToggle');if(rail){rail.title=label;rail.setAttribute('aria-label',label);rail.setAttribute('aria-expanded',String(!collapsed));rail.innerHTML=nowPanelExpandChevronSvg;}if(persist){layoutPrefs.nowPanelCollapsed=collapsed;localStorage.setItem(layoutPrefsKey,JSON.stringify(layoutPrefs));}applyPanelSizes();}
setSidebarCollapsed(Boolean(layoutPrefs.sidebarCollapsed),false);setNowPanelCollapsed(Boolean(layoutPrefs.nowPanelCollapsed),false);
$('#playerNowPanelToggle')?.addEventListener('click',toggleNowPanel);
function applyPanelSizes(){
 const vw=window.innerWidth;
 const nowCollapsed=document.body.classList.contains('now-panel-collapsed')||vw<=1200;
 const expandedNow=Math.max(260,Math.min(380,vw-760,panelSizes.nowPlaying));
 const effectiveNow=nowCollapsed?54:expandedNow;
 const maxLib=Math.max(236,Math.min(440,vw-effectiveNow-560));
 const effectiveLib=Math.max(236,Math.min(maxLib,panelSizes.library));
 document.body.style.setProperty('--library-width',`${effectiveLib}px`);
 document.body.style.setProperty('--now-playing-width',`${expandedNow}px`);
 const fullWindowThreshold=Math.min(1320,Math.round((window.screen?.availWidth||1440)*0.92));
 const isCompactCreate=effectiveLib<300||vw<fullWindowThreshold;
 document.body.classList.toggle('sidebar-narrow',isCompactCreate);
 $('#resizeLibrary')?.setAttribute('aria-valuenow',String(effectiveLib));
 $('#resizeNowPlaying')?.setAttribute('aria-valuenow',String(expandedNow));
}
applyPanelSizes();
let activeResizer=null;
function resizePanelsFromPointer(event){if(!activeResizer)return;const vw=window.innerWidth,nowCollapsed=document.body.classList.contains('now-panel-collapsed')||vw<=1200,effectiveNow=nowCollapsed?54:Math.max(260,Math.min(380,vw-760,panelSizes.nowPlaying)),maxLibrary=Math.max(236,Math.min(440,vw-effectiveNow-560));if(activeResizer==='library'){if(event.clientX<148){setSidebarCollapsed(true,false);}else{if(event.clientX>172)setSidebarCollapsed(false,false);panelSizes.library=Math.max(236,Math.min(maxLibrary,event.clientX));}}else panelSizes.nowPlaying=Math.max(260,Math.min(Math.min(380,vw-panelSizes.library-600),vw-event.clientX));applyPanelSizes();}
function startPanelResize(kind,event){if(event.button!==0||(kind==='nowPlaying'&&window.innerWidth<=1200)||(kind==='library'&&(window.innerWidth<=760||document.body.classList.contains('sidebar-collapsed'))))return;event.preventDefault();activeResizer=kind;document.body.classList.add('panel-resizing');(kind==='library'?$('#resizeLibrary'):$('#resizeNowPlaying')).classList.add('dragging');resizePanelsFromPointer(event);}
function finishPanelResize(){if(!activeResizer)return;$('#resizeLibrary').classList.remove('dragging');$('#resizeNowPlaying').classList.remove('dragging');document.body.classList.remove('panel-resizing');localStorage.setItem('stevsmedia-panel-sizes-v1',JSON.stringify(panelSizes));activeResizer=null;}
$('#resizeLibrary').addEventListener('pointerdown',event=>startPanelResize('library',event));$('#resizeNowPlaying').addEventListener('pointerdown',event=>startPanelResize('nowPlaying',event));document.addEventListener('pointermove',resizePanelsFromPointer);document.addEventListener('pointerup',finishPanelResize);document.addEventListener('pointercancel',finishPanelResize);
function resizePanelByKey(kind,event){if(!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();const delta=event.key==='ArrowRight'?12:-12;if(kind==='library')panelSizes.library+=delta;else panelSizes.nowPlaying-=delta;applyPanelSizes();localStorage.setItem('stevsmedia-panel-sizes-v1',JSON.stringify(panelSizes));}
$('#resizeLibrary').addEventListener('keydown',event=>resizePanelByKey('library',event));$('#resizeNowPlaying').addEventListener('keydown',event=>resizePanelByKey('nowPlaying',event));
window.addEventListener('resize',applyPanelSizes);
function save(){localStorage.setItem(stateKey,JSON.stringify({tracks:state.tracks.map(({objectUrl,...t})=>t),playlists:state.playlists,favorites:state.favorites}));scheduleCloudSave();}
function esc(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function cover(i,extra=''){const [a,b,g]=art[i%art.length];return `<div class="${extra}" style="background:radial-gradient(circle at 68% 28%,${b}cc,transparent 37%),linear-gradient(145deg,${a},#121419)"><span class="cover-glyph">${g}</span></div>`;}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),2400);}
let openSectionKey='made-for-you';
function openHomeSection(sectionKey='made-for-you'){
  openSectionKey=String(sectionKey||'made-for-you');
  setPage('section');
}
window.openHomeSection=openHomeSection;
function setPage(name,push=true){
  if(typeof window.closeTheaterView==='function')window.closeTheaterView(false);
  if(name==='search'){openSearchPopover();$('#globalSearch')?.focus();return;}
  closeSearchPopover();
  const entry={page:name,sectionKey:name==='section'?openSectionKey:'',playlistId:name==='playlist'?openPlaylistId:'',albumId:name==='album'?openAlbumTrackId:'',artistName:name==='artist'?openArtistName:'',artistGlobalId:name==='artist'?openArtistGlobalId:null};
  const curEntry=pageStack[pagePosition];
  const sameAsCur=curEntry&&((typeof curEntry==='string'?curEntry:curEntry.page)===name)&&(typeof curEntry==='string'||(curEntry.sectionKey===entry.sectionKey&&curEntry.playlistId===entry.playlistId&&curEntry.albumId===entry.albumId&&curEntry.artistName===entry.artistName&&curEntry.artistGlobalId===entry.artistGlobalId));
  if(push&&!sameAsCur){pageStack=pageStack.slice(0,pagePosition+1);pageStack.push(entry);pagePosition=pageStack.length-1;}
  $$('.page').forEach(x=>x.classList.toggle('active',x.id===`page-${name}`));
  $$('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===name));
  $('#backButton').disabled=pagePosition===0;
  $('#forwardButton').disabled=pagePosition===pageStack.length-1;
  if(name==='library')renderLibrary();
  if(name==='section')renderSectionGridPage();
  if(name==='playlist')renderPlaylistDetail();
  if(name==='album')renderAlbumDetail();
  if(name==='artist')renderArtistPage();
  if(name==='discography')renderArtistDiscographyPage();
  if(name==='trending')renderWeeklyDiscoveriesCard();
  if(name==='browse')renderBrowse();
  if(name==='profile')window.renderProfilePage?.();
  if(name==='settings')window.renderSettingsPage?.();
  $('.main-area')?.scrollTo({top:0,behavior:'smooth'});
}
function movePage(delta){
  const next=pagePosition+delta;
  if(next<0||next>=pageStack.length)return;
  pagePosition=next;
  const entry=pageStack[pagePosition];
  if(entry&&typeof entry==='object'){
    if(entry.sectionKey)openSectionKey=entry.sectionKey;
    if(entry.playlistId)openPlaylistId=entry.playlistId;
    if(entry.albumId)openAlbumTrackId=entry.albumId;
    if(entry.artistName)openArtistName=entry.artistName;
    openArtistGlobalId=entry.artistGlobalId||null;
    setPage(entry.page,false);
  }else{
    setPage(entry,false);
  }
}
$$('[data-page]').forEach(b=>b.addEventListener('click',()=>setPage(b.dataset.page)));
$$('[data-open-section]').forEach(b=>b.addEventListener('click',()=>openHomeSection(b.dataset.openSection)));
$('#backButton').onclick=()=>movePage(-1);$('#forwardButton').onclick=()=>movePage(1);
function renderDiscoveryAlbums(){const box=$('#discoveryAlbums');if(!box)return;const albums=[...new Map(importedTracks.map(t=>[t.album,t])).values()].slice(0,8);box.innerHTML=albums.map(t=>{const palette=art[(t.art||0)%art.length],coverStyle=t.cover?`background-image:url('${esc(t.cover)}')`:`background:radial-gradient(circle at 68% 25%,${palette[1]},transparent 40%),linear-gradient(145deg,${palette[0]},#101114)`;const versionsCount=allReleaseTracks(t).length;return `<article class="discovery-album" data-discovery-album="${t.id}"><button class="discovery-open" data-open-album="${t.id}" aria-label="Открыть релиз ${esc(t.album)}"><span class="discovery-cover" style="${coverStyle};background-size:cover;background-position:center">${t.cover?'':`<i>${palette[2]}</i>`}</span><b>${esc(t.album)}</b></button><small>${artistCardLinksHtml(t.artist||'StevsMedia')} · Сингл · ${versionsCount} версий</small><button class="discovery-play-button" data-play-album="${t.id}" aria-label="Включить ${esc(t.album)}">${playIconSvg}</button></article>`;}).join('');$$('[data-open-album]').forEach(b=>b.onclick=()=>{openAlbumTrackId=b.dataset.openAlbum;setPage('album');});$$('[data-play-album]').forEach(b=>b.onclick=event=>{event.stopPropagation();const t=trackById(b.dataset.playAlbum);if(t)toggleContextPlayback(allReleaseTracks(t),{contextKey:getReleaseContextKey(t),sourceLabel:t.releaseTitle||t.album||t.title});});syncAllContextPlayButtons();}
const savedReleasesKey='stevsmedia-saved-releases-v1';
function getSavedReleases(){try{const v=JSON.parse(localStorage.getItem(savedReleasesKey)||'[]');return Array.isArray(v)?v:[];}catch{return [];}}
function toggleSavedRelease(trackId){const t=trackById(trackId);if(!t)return;if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({track:t,action:'favorite'}))return;const list=getSavedReleases(),exists=list.includes(t.id),next=exists?list.filter(x=>x!==t.id):[t.id,...list];localStorage.setItem(savedReleasesKey,JSON.stringify(next));if(exists){markSyncDeleted('releases',t.id);if(t.releaseKey)markSyncDeleted('releases',t.releaseKey);}else{clearSyncDeleted('releases',t.id);if(t.releaseKey)clearSyncDeleted('releases',t.releaseKey);}scheduleCloudSave();renderPlaylistNav();renderQuickAccess();if($('#page-album').classList.contains('active'))renderAlbumDetail();toast(exists?`Релиз «${t.releaseTitle||t.album}» удалён из медиатеки`:`Релиз «${t.releaseTitle||t.album}» добавлен в медиатеку`);}
function renderAlbumDetail(){
  const box=$('#albumDetail');if(!box)return;
  if(String(openAlbumTrackId||'').startsWith('dz-album:')){
    renderGlobalAlbumDetail(String(openAlbumTrackId).slice('dz-album:'.length));
    return;
  }
  const t=trackById(openAlbumTrackId);
  if(!t){box.innerHTML='<div class="empty-note">Релиз не найден.</div>';return;}
  const tracks=allReleaseTracks(t),artist=t.artist||'Локальный файл',primaryArtist=String(artist).split(/,\s*/)[0]||artist;
  const following=followedArtists().has(primaryArtist),idx=(t.art||0)%art.length;
  const coverStyle=t.cover?`background-image:url('${esc(t.cover)}')`:`background:radial-gradient(circle at 68% 25%,${art[idx][1]},transparent 40%),linear-gradient(145deg,${art[idx][0]},#101114)`;
  const releaseSaved=getSavedReleases().includes(t.id),isPlayingRel=!audio.paused&&tracks.some(x=>x.id===activeTrackId);
  const isStudioAlbum=Boolean(t.skipAutoVersions);
  const eyebrowText=isStudioAlbum?(tracks.length>1?`АЛЬБОМ${t.year?` · ${t.year}`:''}`:`СИНГЛ${t.year?` · ${t.year}`:''}`):'СИНГЛ · ВСЕ ВЕРСИИ РЕЛИЗА';
  const countText=isStudioAlbum?trackCountLabel(tracks.length):`${tracks.length} версий`;
  const checkCircleSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5 10 17l8.5-9.5"></path></svg>';
  const plusCircleSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"></path></svg>';
  box.innerHTML=`<section class="album-hero"><div class="album-cover-large" style="${coverStyle}">${t.cover?'':`<span>${art[idx][2]}</span>`}</div><div><p class="eyebrow">${esc(eyebrowText)}</p><h1>${esc(t.releaseTitle||t.album||t.title)}</h1><p class="album-byline">${artistLinksHtml(artist)} · ${countText} · ${formatTime(tracks.reduce((sum,x)=>sum+(x.duration||0),0))}</p></div></section><div class="album-toolbar spotify-toolbar"><button class="large-play spotify-play-btn" id="albumPlay" aria-label="${isPlayingRel?'Пауза':'Слушать релиз'}">${isPlayingRel?pauseIconSvg:playIconSvg}</button><button type="button" class="snippet-launch" id="albumSnippets" title="Просмотреть фрагменты треков" aria-label="Просмотреть фрагменты треков" ${tracks.length?'':'disabled'}><span style="background-image:${t.cover?`url('${esc(t.cover)}')`:'none'}">${t.cover?'':'◌'}</span></button><button class="control-button spotify-tb-icon ${shuffleMode>0?'selected':''}" id="albumShuffle" title="Режим перемешивания" aria-pressed="${shuffleMode>0}">${shuffleIconSvg(shuffleMode===2)}</button><button type="button" class="playlist-save-circle ${releaseSaved?'saved':''}" id="albumFavorite" title="${releaseSaved?'Удалить релиз из медиатеки':'Добавить релиз в медиатеку'}" aria-pressed="${releaseSaved}">${releaseSaved?checkCircleSvg:plusCircleSvg}</button><button type="button" class="control-button spotify-tb-icon offline-dl-btn" id="albumDownload" title="Скачать для офлайн">${downloadIconSvg}</button><span class="offline-progress-label" id="albumOfflineProgress" hidden></span><button class="artist-follow-button ${following?'following':''}" id="albumFollow">${following?'Уже подписаны':'Подписаться'}</button></div><div class="track-table-head release-table-head"><span>#</span><span>${isStudioAlbum?'Название':'Название и версия'}</span><span>Прослушивания</span><span>Длительность</span><span></span></div><div class="release-version-rows">${tracks.map((track,i)=>row(track,i,{releaseView:!isStudioAlbum,favoriteButton:true,plays:track.plays||undefined})).join('')}</div>`;
  $('#albumPlay').onclick=()=>toggleContextPlayback(tracks.length?tracks:[t],{contextKey:getReleaseContextKey(t),sourceLabel:t.releaseTitle||t.album||t.title});
  $('#albumSnippets')?.addEventListener('click',()=>openSnippetPlayer({title:t.releaseTitle||t.album||t.title,tracks}));
  $('#albumShuffle').onclick=()=>toggleShuffleFor(tracks);
  $('#albumFavorite').onclick=()=>toggleSavedRelease(t.id);
  syncCollectionOfflineBtn($('#albumDownload'),tracks);
  $('#albumDownload').onclick=()=>toggleCollectionOffline(tracks,$('#albumDownload'),$('#albumOfflineProgress'));
  $('#albumFollow').onclick=()=>toggleArtistFollow(primaryArtist);
  $$('#albumDetail [data-play-track]').forEach(b=>b.onclick=()=>playOrToggle(b.dataset.playTrack,tracks));
  $$('#albumDetail [data-add-track]').forEach(b=>b.onclick=()=>openAddTrackDialog(b.dataset.addTrack));
  $$('#albumDetail [data-toggle-favorite]').forEach(b=>b.onclick=()=>{toggleFavoriteTrack(b.dataset.toggleFavorite);renderAlbumDetail();});
  $$('#albumDetail [data-download-track]').forEach(b=>b.onclick=()=>downloadTrack(b.dataset.downloadTrack));
  $$('#albumDetail [data-rights-track]').forEach(b=>b.onclick=()=>openRightsForTrack(b.dataset.rightsTrack));
}
function renderWeeklyDiscoveriesCard(){const box=$('#weeklyDiscoveriesCard');if(!box)return;const playlist=buildWeeklyDiscoveriesPlaylist(),tracks=playlist.trackIds.map(trackById).filter(Boolean),cover=playlist.cover||tracks[0]?.cover||'';box.innerHTML=`<article class="weekly-discovery-card"><div class="weekly-card-art" style="background-image:${cover?`url('${esc(cover)}')`:'none'}">${cover?'':'✳'}</div><div class="weekly-card-copy"><span class="eyebrow">STEVSMEDIA · ПЕРСОНАЛЬНО</span><h2>Открытия недели</h2><p>${esc(playlist.subtitle)} · ${esc(playlist.durationLabel||'')}</p><div class="weekly-card-actions"><button class="play-cta" id="weeklyCardPlay">▶ Слушать</button><button class="soft-button" id="weeklyCardOpen">Открыть плейлист</button><button class="soft-button" id="weeklyCardSave">${isWeeklySaved()?'✓ В медиатеке':'＋ Добавить в медиатеку'}</button></div></div></article>`;$('#weeklyCardOpen').onclick=()=>{openPlaylistId=weeklyDiscoveriesId;setPage('playlist');};$('#weeklyCardPlay').onclick=()=>{if(tracks.length)toggleContextPlayback(tracks,{playlistId:weeklyDiscoveriesId,contextKey:`playlist:${weeklyDiscoveriesId}`,sourceLabel:'Открытия недели'});else toast('В папке пока нет треков для подборки.');};$('#weeklyCardSave').onclick=toggleWeeklySaved;$('#openWeeklyDiscoveries').onclick=()=>{openPlaylistId=weeklyDiscoveriesId;setPage('playlist');};}
function openArtist(name,opts={}){
  openArtistName=String(name||'').trim();
  openArtistGlobalId=opts&&opts.globalArtistId?String(opts.globalArtistId).trim():null;
  if(openArtistName){
    const box=$('#artistDetail');
    if(box){box.dataset.expanded='0';box.dataset.discogTab='popular';box.dataset.discogAll='false';}
    setPage('artist');
  }
}
function formatShortListeners(n){
  const num=Number(n)||0;
  if(num>=1000000)return `${(num/1000000).toFixed(1).replace('.',',')} млн слушателей за месяц`;
  return `${formattedMetric(num)} ${pluralizeListeners(num)} за месяц`;
}
const verifiedSealSvg='<svg class="verified-seal-svg" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.2l2.3 1.7 2.8-.2 1.2 2.6 2.5 1.3-.3 2.8 1.7 2.3-1.7 2.3.3 2.8-2.5 1.3-1.2 2.6-2.8-.2L12 21.8l-2.3-1.7-2.8.2-1.2-2.6-2.5-1.3.3-2.8L1.8 12l1.7-2.3-.3-2.8 2.5-1.3 1.2-2.6 2.8.2L12 2.2Z"/><path fill="none" stroke="#090a0e" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" d="M8.6 12.2l2.3 2.3 4.8-5.1"/></svg>';
function artistFactIconSvg(kind){
  if(kind==='music')return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l11-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="17" cy="16" r="3"></circle></svg>';
  if(kind==='playlist')return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"></circle><path d="M8 9.5c2.5-.8 5.5-.6 8 .5M8.5 12.5c2-.6 4.6-.4 6.8.4M9.2 15.3c1.6-.4 3.6-.3 5.2.3"></path></svg>';
  if(kind==='ticket')return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2.5a1.5 1.5 0 0 0 0 3V16a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2.5a1.5 1.5 0 0 0 0-3V8Z"></path><path d="M9 6v12"></path></svg>';
  return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="8" r="3.6"></circle><path d="M3.5 20a6.5 6.5 0 0 1 13 0"></path><path d="M16.5 11.5l1.6 1.6 3.2-3.4"></path></svg>';
}
function findArtistProfile(name){
  const profiles=window.STEVSMEDIA_ARTIST_PROFILES||{};
  if(!name)return null;
  if(profiles[name])return profiles[name];
  const lower=String(name).trim().toLowerCase();
  const key=Object.keys(profiles).find(k=>k.toLowerCase()===lower);
  return key?profiles[key]:null;
}
function getArtistProfileData(name,tracks){
  const custom=findArtistProfile(name);
  const listeners=getLiveArtistListeners(name);
  const albumsSet=new Set(tracks.map(t=>t.releaseTitle||t.album||t.title));
  if(custom)return{...custom,monthlyListeners:listeners};
  return {
    name,
    verified:true,
    verifiedLabel:'Подтверждено StevsMedia',
    verifiedDesc:'Согласно требованиям StevsMedia у этого исполнителя достаточно активных слушателей, чтобы подтвердить подлинность профиля.',
    avatar:tracks.find(t=>t.cover)?.cover||'',
    banner:tracks.find(t=>t.cover)?.cover||'',
    monthlyListeners:listeners,
    followers:Math.max(12000,Math.round(listeners*0.48)),
    bio:`${name} · Каталог StevsMedia`,
    authorCredit:`Автор публикации: ${name}`,
    facts:[
      {icon:'music',text:`В каталоге StevsMedia доступно ${trackCountLabel(tracks.length)} и ${albumsSet.size} релизов.`},
      {icon:'playlist',text:'Треки исполнителя включены в персональные подборки и «Открытия недели».'},
      {icon:'verified',text:'Профиль подтверждён в StevsMedia for Artists.'}
    ],
    topCities:[
      {city:'Moscow, RU',listeners:Math.round(listeners*0.08)},
      {city:'Los Angeles, US',listeners:Math.round(listeners*0.06)},
      {city:'London, GB',listeners:Math.round(listeners*0.05)},
      {city:'Berlin, DE',listeners:Math.round(listeners*0.04)},
      {city:'Warsaw, PL',listeners:Math.round(listeners*0.03)}
    ]
  };
}
function artistSocialIconSvg(id){
  if(id==='spotify')return '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.58 14.42a.75.75 0 0 1-1.03.25c-2.82-1.72-6.37-2.11-10.55-1.15a.75.75 0 0 1-.33-1.46c4.58-1.05 8.5-.6 11.66 1.33a.75.75 0 0 1 .25 1.03Zm1.22-2.72a.94.94 0 0 1-1.29.31c-3.23-1.99-8.15-2.56-11.97-1.4a.94.94 0 0 1-.55-1.8c4.36-1.32 9.79-.68 13.5 1.6a.94.94 0 0 1 .31 1.29Zm.11-2.83c-3.87-2.3-10.26-2.51-13.96-1.39a1.12 1.12 0 1 1-.65-2.15c4.25-1.29 11.31-1.04 15.77 1.61a1.12 1.12 0 0 1-1.16 1.93Z"/></svg>';
  if(id==='youtube')return '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.75 2.75 0 0 0-1.94-1.95C17.95 4.8 12 4.8 12 4.8s-5.95 0-7.66.45A2.75 2.75 0 0 0 2.4 7.2 28.8 28.8 0 0 0 1.95 12c0 1.63.16 3.24.45 4.8a2.75 2.75 0 0 0 1.94 1.95c1.71.45 7.66.45 7.66.45s5.95 0 7.66-.45a2.75 2.75 0 0 0 1.94-1.95c.3-1.56.45-3.17.45-4.8 0-1.63-.15-3.24-.45-4.8ZM10 15.2V8.8l5.3 3.2-5.3 3.2Z"/></svg>';
  if(id==='instagram')return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"></rect><circle cx="12" cy="12" r="4"></circle><circle cx="17.3" cy="6.7" r="1" fill="currentColor" stroke="none"></circle></svg>';
  if(id==='soundcloud')return '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d="M18.1 10.6c-.34 0-.67.07-.97.2a4.6 4.6 0 0 0-4.53-3.8c-.48 0-.94.08-1.37.22-.22.07-.33.2-.33.43v8.1c0 .25.2.45.45.45h6.75a2.8 2.8 0 1 0 0-5.6ZM9.6 8.3a.55.55 0 0 0-.55.55v6.8a.55.55 0 1 0 1.1 0v-6.8a.55.55 0 0 0-.55-.55Zm-2.1 1.3a.55.55 0 0 0-.55.55v5.5a.55.55 0 1 0 1.1 0v-5.5a.55.55 0 0 0-.55-.55Zm-2.1 1.4a.55.55 0 0 0-.55.55v4.1a.55.55 0 1 0 1.1 0v-4.1a.55.55 0 0 0-.55-.55Zm-2.1 1.4a.55.55 0 0 0-.55.55v2.4a.55.55 0 1 0 1.1 0v-2.4a.55.55 0 0 0-.55-.55Z"/></svg>';
  if(id==='x')return '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M18.24 2.25h3.31l-7.23 8.26 8.5 11.24h-6.66l-5.21-6.82-5.97 6.82H1.67l7.73-8.84L1.25 2.25h6.83l4.71 6.23 5.45-6.23Zm-1.16 17.52h1.83L7.08 4.13H5.12l11.96 15.64Z"/></svg>';
  if(id==='tiktok')return '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 1 1-2-2.75V9.4a6.33 6.33 0 1 0 5.45 6.27V8.76a8.26 8.26 0 0 0 4.77 1.52V6.84a4.85 4.85 0 0 1-1-.15Z"/></svg>';
  return '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7.07 0l2.83-2.83a5 5 0 0 0-7.07-7.07L11.2 5.73"></path><path d="M14 10a5 5 0 0 0-7.07 0L4.1 12.83a5 5 0 1 0 7.07 7.07l1.62-1.62"></path></svg>';
}
function renderArtistSocialLinks(prof,variant='rows'){
  const socials=Array.isArray(prof?.socials)
    ? prof.socials.filter(s=>s&&typeof s.url==='string'&&/^https:\/\//i.test(s.url)&&s.label)
    : [];
  if(!socials.length)return '';
  if(variant==='chips'){
    return `<div class="artist-verified-socials">
      <div class="artist-socials-heading">Официальные площадки</div>
      <div class="artist-verified-socials-grid">
        ${socials.map(s=>`<a class="artist-verified-social-chip social-${esc(s.id||'link')}" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(prof.name)} — ${esc(s.label)}"><span class="artist-social-ico">${artistSocialIconSvg(s.id)}</span><span>${esc(s.label)}</span><span class="artist-social-ext" aria-hidden="true">↗</span></a>`).join('')}
      </div>
    </div>`;
  }
  return `<div class="artist-socials-section">
    <div class="artist-socials-heading">Официальные ссылки</div>
    <div class="artist-socials-list">
      ${socials.map(s=>`<a class="artist-social-link social-${esc(s.id||'link')}" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="Открыть ${esc(prof.name)} в ${esc(s.label)}"><span class="artist-social-ico">${artistSocialIconSvg(s.id)}</span><span class="artist-social-label">${esc(s.label)}</span><span class="artist-social-ext" aria-hidden="true">↗</span></a>`).join('')}
    </div>
  </div>`;
}
function openArtistVerifiedModal(name,tracks){
  const dlg=$('#artistVerifiedDialog'),body=$('#artistVerifiedDialogBody');if(!dlg||!body)return;
  const prof=getArtistProfileData(name,tracks);
  body.innerHTML=`
    <h2 class="artist-modal-heading">Значки исполнителя</h2>
    <div class="artist-verified-glass-card">
      <div class="artist-verified-card-title">${verifiedSealSvg}<b>${esc(prof.verifiedLabel)}</b></div>
      <p>${esc(prof.verifiedDesc)}</p>
    </div>
    ${renderArtistSocialLinks(prof,'chips')}
    <div class="artist-beta-heading">
      <h3>Информация об исполнителе</h3>
    </div>
    <ul class="artist-facts-list">
      ${prof.facts.map(f=>`<li><span class="artist-fact-ico">${artistFactIconSvg(f.icon)}</span><span>${esc(f.text)}</span></li>`).join('')}
    </ul>`;
  if(!dlg.open)dlg.showModal();
}
function openArtistAboutModal(name,tracks){
  const dlg=$('#artistAboutDialog'),body=$('#artistAboutDialogBody');if(!dlg||!body)return;
  const prof=getArtistProfileData(name,tracks);
  body.innerHTML=`
    <div class="artist-about-modal-grid">
      <div class="artist-about-stats-col">
        <div class="artist-big-stat">
          <b>${formattedMetric(prof.followers)}</b>
          <span>Подписчики</span>
        </div>
        <div class="artist-big-stat">
          <b>${formattedMetric(prof.monthlyListeners)}</b>
          <span>Слушатели за месяц</span>
        </div>
        <div class="artist-cities-list">
          ${(prof.topCities||[]).map(c=>`<div class="artist-city-row"><b>${esc(c.city)}</b><small>${formattedMetric(c.listeners)} ${pluralizeListeners(c.listeners)}</small></div>`).join('')}
        </div>
        ${renderArtistSocialLinks(prof,'rows')}
      </div>
      <div class="artist-about-bio-col">
        <h2 class="artist-about-bio-title">${esc(prof.bio||prof.name)}</h2>
        <div class="artist-about-author-row">
          <span class="artist-about-mini-av">${prof.avatar?`<img src="${esc(prof.avatar)}" alt="${esc(prof.name)}">`:esc(prof.name.slice(0,1))}</span>
          <span>${esc(prof.authorCredit||`Автор публикации: ${prof.name}`)}</span>
        </div>
        <div class="artist-about-facts-card">
          <div class="artist-beta-heading">
            <h3>Информация об исполнителе</h3>
          </div>
          <ul class="artist-facts-list">
            <li><span class="artist-fact-ico verified-inline">${verifiedSealSvg}</span><span>${esc(prof.verifiedDesc)}</span></li>
            ${prof.facts.map(f=>`<li><span class="artist-fact-ico">${artistFactIconSvg(f.icon)}</span><span>${esc(f.text)}</span></li>`).join('')}
          </ul>
        </div>
      </div>
    </div>`;
  if(!dlg.open)dlg.showModal();
}
function renderArtistPage(){
  const box=$('#artistDetail');if(!box)return;
  const name=openArtistName||'Исполнитель';
  const matchArtist=t=>String(t.artist||'').split(/,\s*/).some(a=>a.trim().toLowerCase()===name.toLowerCase());
  const localTracks=allTracks().filter(matchArtist).sort((a,b)=>(Number(b.plays)||artistMetric(`${b.id}:${name}`)*17)-(Number(a.plays)||artistMetric(`${a.id}:${name}`)*17));
  const hasLocalCurated=Boolean(findArtistProfile(name))&&localTracks.length>0&&!openArtistGlobalId;
  if(!hasLocalCurated&&(localTracks.length===0||openArtistGlobalId)){
    renderGlobalArtistPage(name,openArtistGlobalId);
    return;
  }
  const tracks=localTracks;
  const prof=getArtistProfileData(name,tracks);
  const expandLevel=Number(box.dataset.expanded||'0');
  const visibleLimit=expandLevel===0?5:expandLevel===1?15:tracks.length;
  const top=tracks.slice(0,visibleLimit);
  const discogTab=box.dataset.discogTab||'popular';
  const showAllDiscog=box.dataset.discogAll==='true';

  // Group all artist tracks into real albums sorted by year & popularity!
  const albumMap=new Map();
  tracks.forEach(t=>{
    const key=t.releaseKey||String(t.album||t.title).toLowerCase();
    if(!albumMap.has(key)){
      albumMap.set(key,{
        key,
        seed:t,
        title:t.releaseTitle||t.album||t.title,
        year:t.year||2024,
        cover:t.cover||prof.avatar||'',
        art:t.art||0,
        tracks:[],
        totalPlays:0,
        isStudioAlbum:Boolean(t.skipAutoVersions)
      });
    }
    const entry=albumMap.get(key);
    entry.tracks.push(t);
    entry.totalPlays+=Number(t.plays)||artistMetric(`${t.id}:${name}`)*17;
    if(t.year&&t.year>entry.year)entry.year=t.year;
    if(!entry.cover&&t.cover)entry.cover=t.cover;
  });
  let discogList=[...albumMap.values()];
  const albumsOnly=discogList.filter(a=>a.tracks.length>1).sort((a,b)=>(b.year-a.year)||(b.tracks.length-a.tracks.length));
  const singlesOnly=discogList.filter(a=>a.tracks.length===1).sort((a,b)=>(b.year-a.year)||(b.totalPlays-a.totalPlays));
  const popularDiscog=[...discogList].sort((a,b)=>(b.totalPlays-a.totalPlays)||(b.year-a.year));
  const activeDiscog=discogTab==='albums'?albumsOnly:discogTab==='singles'?singlesOnly:popularDiscog;
  const visibleDiscog=showAllDiscog?activeDiscog:activeDiscog.slice(0,12);

  const followed=followedArtists().has(name);
  const listeners=prof.monthlyListeners;
  const isPlayingArtist=!audio.paused&&tracks.some(t=>t.id===activeTrackId);
  const hasFogBanner=Boolean(prof.banner);
  const snippetThumb=tracks[0]?.cover||prof.avatar||'';
  const expandLabel=expandLevel===0?'Ещё':(expandLevel===1&&tracks.length>15?`Показать все (${tracks.length})`:'Свернуть');

  box.innerHTML=`
    <section class="artist-hero artist-hero-spotify ${hasFogBanner?'has-fog-banner':''}" style="--artist-hero-image:${prof.banner?`url('${esc(prof.banner)}')`:'none'}">
      <div class="artist-hero-fog artist-hero-fog-a" aria-hidden="true"></div>
      <div class="artist-hero-fog artist-hero-fog-b" aria-hidden="true"></div>
      <div class="artist-hero-inner">
        <div class="artist-hero-avatar-wrap" aria-hidden="true">
          ${prof.avatar?`<img class="artist-hero-avatar" src="${esc(prof.avatar)}" alt="${esc(name)}">`:`<span class="artist-hero-avatar-letter">${esc(name.slice(0,1).toUpperCase())}</span>`}
          <span class="artist-avatar-mist"></span>
        </div>
        <div class="artist-hero-content">
          <h1>${esc(name)}</h1>
          <button type="button" class="artist-verified artist-verified-btn" id="artistVerifiedBtn" title="Значки и информация об исполнителе">
            ${verifiedSealSvg}
            <span>${esc(prof.verifiedLabel)}</span>
          </button>
          <p class="artist-listeners-line">${esc(formatShortListeners(listeners))}</p>
        </div>
      </div>
    </section>

    <div class="artist-toolbar spotify-toolbar">
      <button class="large-play spotify-play-btn" id="artistPlay" aria-label="${isPlayingArtist?'Пауза':'Слушать исполнителя'}">${isPlayingArtist?pauseIconSvg:playIconSvg}</button>
      <button type="button" class="snippet-launch" id="artistSnippets" title="Просмотреть фрагменты треков" aria-label="Просмотреть фрагменты треков" ${tracks.length?'':'disabled'}><span style="background-image:${snippetThumb?`url('${esc(snippetThumb)}')`:'none'}">${snippetThumb?'':'◌'}</span></button>
      <button class="control-button spotify-tb-icon ${shuffled?'selected':''}" id="artistShuffle" aria-label="Перемешать треки">${shuffleIconSvg(shuffleMode===2)}</button>
      <button type="button" class="control-button spotify-tb-icon offline-dl-btn" id="artistDownload" title="Скачать треки для офлайн" aria-label="Скачать треки для офлайн">${downloadIconSvg}</button>
      <span class="offline-progress-label" id="artistOfflineProgress" hidden></span>
      <button class="artist-follow-button ${followed?'following':''}" id="artistFollow">${followed?'Уже подписаны':'Подписаться'}</button>
  <button class="control-button spotify-tb-icon" id="artistMore" aria-label="Другие действия">•••</button>
    </div>

    <section class="artist-popular">
      <div class="section-heading"><div><h2>Популярные треки</h2></div></div>
      <div class="artist-track-list spotify-artist-rows">
        ${top.length?top.map((track,index)=>row(track,index,{favoriteButton:true,plays:Number(track.plays)||artistMetric(`${track.id}:${name}`)*17})).join(''):'<p class="empty-note">Для этого исполнителя пока нет треков в локальной медиатеке.</p>'}
      </div>
      ${tracks.length>5?`<button class="artist-expand-button" id="artistExpand">${expandLabel}</button>`:''}
    </section>

    ${discogList.length?`
      <section class="artist-discography">
        <div class="section-heading artist-discog-head">
          <div><h2>Дискография</h2></div>
          ${activeDiscog.length>0?`<button type="button" class="text-button" id="artistDiscogShowAll">Показать все (${activeDiscog.length})</button>`:''}
        </div>
        <div class="artist-discog-pills" role="tablist">
          <button type="button" class="${discogTab==='popular'?'selected':''}" data-discog-tab="popular">Популярные релизы</button>
          ${albumsOnly.length?`<button type="button" class="${discogTab==='albums'?'selected':''}" data-discog-tab="albums">Альбомы (${albumsOnly.length})</button>`:''}
          ${singlesOnly.length?`<button type="button" class="${discogTab==='singles'?'selected':''}" data-discog-tab="singles">Синглы и EP (${singlesOnly.length})</button>`:''}
        </div>
        <div class="artist-discog-grid">
          ${visibleDiscog.map(alb=>{
            const p=art[(alb.art||0)%art.length];
            const relBg=alb.cover?`background-image:url('${esc(alb.cover)}')`:`background:radial-gradient(circle at 68% 25%,${p[1]},transparent 40%),linear-gradient(145deg,${p[0]},#101114)`;
            const metaLine=alb.isStudioAlbum
              ? `${alb.year} · ${alb.tracks.length>1?`Альбом · ${trackCountLabel(alb.tracks.length)}`:'Сингл'}`
              : `Сингл · ${allReleaseTracks(alb.seed).length} версий`;
            return `<article class="home-media-card artist-album-card">
              <button type="button" class="home-media-main" data-open-artist-release="${esc(alb.seed.id)}">
                <span class="home-media-cover" style="${relBg}">${alb.cover?'':`<span class="cover-glyph">${p[2]}</span>`}</span>
                <b>${esc(alb.title)}</b>
              </button>
              <button type="button" class="home-media-play-btn" data-play-artist-release="${esc(alb.seed.id)}" aria-label="Слушать ${esc(alb.title)}">${playIconSvg}</button>
              <small class="home-media-artist">${esc(metaLine)}</small>
            </article>`;
          }).join('')}
        </div>
      </section>`:''}

    <section class="artist-about-section">
      <h2>Об исполнителе</h2>
      <button type="button" class="artist-about-card-spotify" id="artistAboutCardBtn" aria-label="Подробнее об исполнителе ${esc(name)}">
        <div class="artist-about-card-fog" aria-hidden="true"></div>
        <div class="artist-about-card-avatar">
          ${prof.avatar?`<img src="${esc(prof.avatar)}" alt="${esc(name)}">`:`<span>${esc(name.slice(0,1))}</span>`}
          <span class="artist-about-name-tag">${esc(name)}</span>
        </div>
        <div class="artist-about-card-meta">
          <b>${formattedMetric(listeners)} ${pluralizeListeners(listeners)} за месяц</b>
          <p>${esc(prof.bio||`${trackCountLabel(tracks.length)} в каталоге StevsMedia`)}</p>
        </div>
      </button>
    </section>`;

  $('#artistPlay').onclick=()=>{if(!tracks.length){toast('У этого исполнителя пока нет треков в медиатеке.');return;}toggleContextPlayback(tracks,{artist:name,contextKey:`artist:${name.toLowerCase()}`,sourceLabel:`${name} · Популярное`});};
  $('#artistSnippets')?.addEventListener('click',()=>openSnippetPlayer({title:name,tracks}));
  $('#artistShuffle').onclick=()=>tracks.length?toggleShuffleFor(tracks):toast('Перемешивать пока нечего.');
  syncCollectionOfflineBtn($('#artistDownload'),tracks);
  $('#artistDownload').onclick=()=>toggleCollectionOffline(tracks,$('#artistDownload'),$('#artistOfflineProgress'));
  $('#artistFollow').onclick=()=>toggleArtistFollow(name);
  $('#artistVerifiedBtn')?.addEventListener('click',()=>openArtistVerifiedModal(name,tracks));
  $('#artistAboutCardBtn')?.addEventListener('click',()=>openArtistAboutModal(name,tracks));
  $('#artistMore')?.addEventListener('click',event=>openArtistActionMenu(name,tracks,event.currentTarget));
  $('#artistExpand')?.addEventListener('click',()=>{
    const next=expandLevel===0?1:(expandLevel===1&&tracks.length>15?2:0);
    box.dataset.expanded=String(next);
    renderArtistPage();
  });
  $$('#artistDetail [data-discog-tab]').forEach(btn=>{
    btn.onclick=()=>{box.dataset.discogTab=btn.dataset.discogTab;box.dataset.discogAll='false';renderArtistPage();};
  });
  $('#artistDiscogShowAll')?.addEventListener('click',()=>{
    const initialFilter=discogTab==='albums'?'albums':discogTab==='singles'?'singles':'all';
    openArtistDiscography(name,initialFilter);
  });
  $$('#artistDetail [data-play-track]').forEach(button=>button.onclick=()=>playOrToggle(button.dataset.playTrack,tracks));
  $$('#artistDetail [data-add-track]').forEach(button=>button.onclick=()=>openAddTrackDialog(button.dataset.addTrack));
  $$('#artistDetail [data-toggle-favorite]').forEach(button=>button.onclick=()=>toggleFavoriteTrack(button.dataset.toggleFavorite));
  $$('#artistDetail [data-open-artist-release]').forEach(button=>button.onclick=()=>{openAlbumTrackId=button.dataset.openArtistRelease;setPage('album');});
  $$('#artistDetail [data-play-artist-release]').forEach(button=>button.onclick=event=>{event.stopPropagation();const rel=trackById(button.dataset.playArtistRelease);if(rel)toggleContextPlayback(allReleaseTracks(rel),{contextKey:getReleaseContextKey(rel),sourceLabel:rel.releaseTitle||rel.album||rel.title});});
  syncAllContextPlayButtons();
}

let openDiscographyArtist=null;
let discogViewFilter='all';
let discogViewSort='date';
let discogViewMode='list';

function artistMatchesTrack(name,track){
  const target=String(name||'').trim().toLowerCase();
  if(!target||!track)return false;
  return String(track.artist||'').split(/,\s*/).some(a=>a.trim().toLowerCase()===target);
}

function buildArtistDiscographyList(name){
  const tracks=allTracks().filter(t=>artistMatchesTrack(name,t));
  const prof=getArtistProfileData(name,tracks);
  const albumMap=new Map();
  tracks.forEach(t=>{
    const key=t.releaseKey||String(t.album||t.title).toLowerCase();
    if(!albumMap.has(key)){
      albumMap.set(key,{
        key,
        seed:t,
        title:t.releaseTitle||t.album||t.title,
        year:Number(t.year)||2024,
        cover:t.cover||prof.avatar||'',
        art:t.art||0,
        tracks:[],
        totalPlays:0,
        isStudioAlbum:Boolean(t.skipAutoVersions)
      });
    }
    const entry=albumMap.get(key);
    entry.tracks.push(t);
    entry.totalPlays+=Number(t.plays)||artistMetric(`${t.id}:${name}`)*17;
    if(Number(t.year)&&Number(t.year)>entry.year)entry.year=Number(t.year);
    if(!entry.cover&&t.cover)entry.cover=t.cover;
  });
  return [...albumMap.values()].map(entry=>{
    const n=entry.tracks.length;
    const kind=n>=7?'Альбом':n>=2?'Мини-альбом':'Сингл';
    const isAlbum=n>=2;
    return {...entry,kind,isAlbum};
  });
}

function openArtistDiscography(name,initialFilter='all'){
  openDiscographyArtist=name||openArtistName||'BONES';
  discogViewFilter=initialFilter||'all';
  discogViewMode='list';
  setPage('discography');
}

function renderArtistDiscographyPage(){
  const box=$('#artistDiscographyPage');
  if(!box)return;
  const name=openDiscographyArtist||openArtistName||'BONES';
  openDiscographyArtist=name;
  const allReleases=buildArtistDiscographyList(name);
  const albumsCount=allReleases.filter(r=>r.isAlbum).length;
  const singlesCount=allReleases.filter(r=>!r.isAlbum).length;

  let filtered=allReleases;
  if(discogViewFilter==='albums')filtered=allReleases.filter(r=>r.isAlbum);
  else if(discogViewFilter==='singles')filtered=allReleases.filter(r=>!r.isAlbum);

  const sorted=[...filtered].sort((a,b)=>{
    if(discogViewSort==='popular')return (b.totalPlays-a.totalPlays)||(b.year-a.year);
    if(discogViewSort==='alpha')return a.title.localeCompare(b.title,'ru',{sensitivity:'base'});
    return (b.year-a.year)||(b.tracks.length-a.tracks.length)||(b.totalPlays-a.totalPlays);
  });

  const savedReleases=new Set(getSavedReleases());
  const checkCircleSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5 10 17l8.5-9.5"></path></svg>';
  const plusCircleSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"></path></svg>';
  const listViewSvg='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"></path></svg>';
  const gridViewSvg='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.2"></rect><rect x="14" y="3" width="7" height="7" rx="1.2"></rect><rect x="3" y="14" width="7" height="7" rx="1.2"></rect><rect x="14" y="14" width="7" height="7" rx="1.2"></rect></svg>';

  const bodyHtml=!sorted.length
    ? '<p class="empty-note">В этой категории релизов пока нет.</p>'
    : discogViewMode==='grid'
      ? `<div class="artist-discog-grid discog-full-grid">
          ${sorted.map(alb=>{
            const p=art[(alb.art||0)%art.length];
            const relBg=alb.cover?`background-image:url('${esc(alb.cover)}')`:`background:radial-gradient(circle at 68% 25%,${p[1]},transparent 40%),linear-gradient(145deg,${p[0]},#101114)`;
            return `<article class="home-media-card artist-album-card">
              <button type="button" class="home-media-main" data-discog-open-release="${esc(alb.seed.id)}">
                <span class="home-media-cover" style="${relBg}">${alb.cover?'':`<span class="cover-glyph">${p[2]}</span>`}</span>
                <b>${esc(alb.title)}</b>
              </button>
              <button type="button" class="home-media-play-btn" data-discog-play-release="${esc(alb.seed.id)}" aria-label="Слушать ${esc(alb.title)}">${playIconSvg}</button>
              <small class="home-media-artist">${esc(`${alb.year} · ${alb.kind} · ${trackCountLabel(alb.tracks.length)}`)}</small>
            </article>`;
          }).join('')}
        </div>`
      : `<div class="discog-expanded-list">
          ${sorted.map(alb=>{
            const p=art[(alb.art||0)%art.length];
            const relBg=alb.cover?`background-image:url('${esc(alb.cover)}')`:`background:radial-gradient(circle at 68% 25%,${p[1]},transparent 40%),linear-gradient(145deg,${p[0]},#101114)`;
            const relTracks=alb.tracks.length?alb.tracks:allReleaseTracks(alb.seed);
            const totalDur=relTracks.reduce((sum,x)=>sum+(Number(x.duration)||0),0);
            const isPlayingRel=!audio.paused&&relTracks.some(x=>x.id===activeTrackId);
            const isSaved=savedReleases.has(alb.seed.id);
            const allOff=relTracks.length>0&&relTracks.every(x=>offlineTrackIds.has(x.id));
            return `<section class="discog-release-block" data-discog-release="${esc(alb.seed.id)}">
              <div class="discog-release-head">
                <button type="button" class="discog-cover-lg" data-discog-open-release="${esc(alb.seed.id)}" style="${relBg}" aria-label="Открыть релиз ${esc(alb.title)}">${alb.cover?'':`<span>${p[2]}</span>`}</button>
                <div class="discog-release-meta">
                  <button type="button" class="discog-release-title" data-discog-open-release="${esc(alb.seed.id)}">${esc(alb.title)}</button>
                  <p class="discog-release-sub">${esc(alb.kind)} · ${esc(String(alb.year))} · ${esc(trackCountLabel(relTracks.length))}${totalDur?` · ${formatTime(totalDur)}`:''}</p>
                  <div class="discog-release-actions">
                    <button type="button" class="discog-play-circle ${isPlayingRel?'playing':''}" data-discog-play-release="${esc(alb.seed.id)}" aria-label="${isPlayingRel?'Пауза':'Слушать'} ${esc(alb.title)}">${isPlayingRel?pauseIconSvg:playIconSvg}</button>
                    <button type="button" class="discog-icon-btn ${isSaved?'saved':''}" data-discog-save-release="${esc(alb.seed.id)}" title="${isSaved?'Удалить из медиатеки':'Добавить в медиатеку'}" aria-pressed="${isSaved}">${isSaved?checkCircleSvg:plusCircleSvg}</button>
                    <button type="button" class="discog-icon-btn offline-dl-btn ${allOff?'downloaded':''}" data-discog-dl-release="${esc(alb.seed.id)}" title="${allOff?'Скачано для офлайн':'Скачать релиз офлайн'}">${allOff?checkCircleSvg:downloadIconSvg}</button>
                    <button type="button" class="discog-icon-btn" data-discog-open-release="${esc(alb.seed.id)}" title="Открыть страницу релиза">•••</button>
                  </div>
                </div>
              </div>
              <div class="discog-track-table">
                <div class="track-table-head discog-table-head">
                  <span>#</span>
                  <span>Название</span>
                  <span>Прослушивания</span>
                  <span>⏱</span>
                  <span></span>
                </div>
                <div class="discog-track-rows">
                  ${relTracks.map((track,idx)=>row(track,idx,{favoriteButton:true,plays:Number(track.plays)||artistMetric(`${track.id}:${name}`)*17})).join('')}
                </div>
              </div>
            </section>`;
          }).join('')}
        </div>`;

  box.innerHTML=`
    <header class="discog-topbar">
      <div class="discog-topbar-left">
        <button type="button" class="discog-back-btn" id="discogBackToArtist" title="Назад к исполнителю" aria-label="Назад к исполнителю">←</button>
        <div class="discog-topbar-title">
          <h1>${esc(name)}</h1>
          <span>Дискография · ${esc(String(sorted.length))} из ${esc(String(allReleases.length))}</span>
        </div>
      </div>
      <div class="discog-topbar-controls">
        <div class="discog-filter-pills" role="tablist" aria-label="Фильтр дискографии">
          <button type="button" class="${discogViewFilter==='all'?'selected':''}" data-discog-filter="all">Все (${allReleases.length})</button>
          ${albumsCount?`<button type="button" class="${discogViewFilter==='albums'?'selected':''}" data-discog-filter="albums">Альбомы (${albumsCount})</button>`:''}
          ${singlesCount?`<button type="button" class="${discogViewFilter==='singles'?'selected':''}" data-discog-filter="singles">Синглы и EP (${singlesCount})</button>`:''}
        </div>
        <select class="discog-sort-select" id="discogSortSelect" aria-label="Сортировка релизов">
          <option value="date" ${discogViewSort==='date'?'selected':''}>Дата выпуска</option>
          <option value="popular" ${discogViewSort==='popular'?'selected':''}>Популярность</option>
          <option value="alpha" ${discogViewSort==='alpha'?'selected':''}>По алфавиту</option>
        </select>
        <div class="discog-view-toggle" role="group" aria-label="Вид дискографии">
          <button type="button" class="${discogViewMode==='list'?'selected':''}" data-discog-mode="list" title="Развёрнутый список">${listViewSvg}</button>
          <button type="button" class="${discogViewMode==='grid'?'selected':''}" data-discog-mode="grid" title="Сетка обложек">${gridViewSvg}</button>
        </div>
      </div>
    </header>
    <div class="discog-body">${bodyHtml}</div>`;

  $('#discogBackToArtist')?.addEventListener('click',()=>openArtist(name));
  $$('#artistDiscographyPage [data-discog-filter]').forEach(btn=>{
    btn.onclick=()=>{discogViewFilter=btn.dataset.discogFilter;renderArtistDiscographyPage();};
  });
  $('#discogSortSelect')?.addEventListener('change',e=>{
    discogViewSort=e.currentTarget.value;
    renderArtistDiscographyPage();
  });
  $$('#artistDiscographyPage [data-discog-mode]').forEach(btn=>{
    btn.onclick=()=>{discogViewMode=btn.dataset.discogMode;renderArtistDiscographyPage();};
  });
  $$('#artistDiscographyPage [data-discog-open-release]').forEach(btn=>{
    btn.onclick=()=>{openAlbumTrackId=btn.dataset.discogOpenRelease;setPage('album');};
  });
  $$('#artistDiscographyPage [data-discog-play-release]').forEach(btn=>{
    btn.onclick=event=>{
      event.stopPropagation();
      const rel=trackById(btn.dataset.discogPlayRelease);
      if(!rel)return;
      const alb=sorted.find(a=>a.seed.id===rel.id);
      const list=alb?.tracks?.length?alb.tracks:allReleaseTracks(rel);
      toggleContextPlayback(list,{contextKey:getReleaseContextKey(rel),sourceLabel:rel.releaseTitle||rel.album||rel.title});
      renderArtistDiscographyPage();
    };
  });
  $$('#artistDiscographyPage [data-discog-save-release]').forEach(btn=>{
    btn.onclick=event=>{
      event.stopPropagation();
      toggleSavedRelease(btn.dataset.discogSaveRelease);
      renderArtistDiscographyPage();
    };
  });
  $$('#artistDiscographyPage [data-discog-dl-release]').forEach(btn=>{
    btn.onclick=event=>{
      event.stopPropagation();
      const rel=trackById(btn.dataset.discogDlRelease);
      if(!rel)return;
      const alb=sorted.find(a=>a.seed.id===rel.id);
      const list=alb?.tracks?.length?alb.tracks:allReleaseTracks(rel);
      toggleCollectionOffline(list,btn,null);
    };
  });
  $$('#artistDiscographyPage .discog-release-block').forEach(block=>{
    const seedId=block.dataset.discogRelease;
    const alb=sorted.find(a=>a.seed.id===seedId);
    const list=alb?.tracks||[];
    block.querySelectorAll('[data-play-track]').forEach(btn=>{
      btn.onclick=()=>playOrToggle(btn.dataset.playTrack,list);
    });
    block.querySelectorAll('[data-add-track]').forEach(btn=>{
      btn.onclick=()=>openAddTrackDialog(btn.dataset.addTrack);
    });
    block.querySelectorAll('[data-toggle-favorite]').forEach(btn=>{
      btn.onclick=()=>{toggleFavoriteTrack(btn.dataset.toggleFavorite);renderArtistDiscographyPage();};
    });
  });
  syncAllContextPlayButtons();
}

let snippetFadeTimer=null,snippetTransitionTimer=null;
const snippetVolOnSvg='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"></path><path d="M15.5 8.5a5 5 0 0 1 0 7"></path><path d="M18.8 5.5a9 9 0 0 1 0 13"></path></svg>';
const snippetVolOffSvg='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4V5Z"></path><path d="m22 9-6 6M16 9l6 6"></path></svg>';
const snippetPlusSvg='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M12 5v14M5 12h14"></path></svg>';
const snippetCheckSvg='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 9.8 17.3 19 7.5"></path></svg>';
function syncSnippetPlayIcon(){
  const btn=$('#snippetPlay');
  if(!btn)return;
  const playing=Boolean(!audio.paused&&audio.currentSrc);
  btn.innerHTML=playing?pauseIconSvg:playIconSvg;
  btn.setAttribute('aria-label',playing?'Пауза':'Воспроизвести');
  $('#snippetPlayer')?.classList.toggle('playing',playing);
}
function syncSnippetMuteIcon(){
  const btn=$('#snippetMute');
  if(!btn)return;
  const muted=audio.muted||audio.volume===0;
  btn.innerHTML=muted?snippetVolOffSvg:snippetVolOnSvg;
  btn.title=muted?'Включить звук':'Выключить звук';
  btn.setAttribute('aria-label',btn.title);
}
function getSnippetSessionTracks(){
  if(!snippetSession)return[];
  if(snippetSession.playlistId){
    const pl=playlistById(snippetSession.playlistId);
    return (pl?.trackIds||[]).map(trackById).filter(t=>t&&!isTrackHidden(snippetSession.playlistId,t.id));
  }
  return (snippetSession.customTrackIds||[]).map(trackById).filter(Boolean);
}
function fadeSnippetAudio(target,duration=140,done){clearInterval(snippetFadeTimer);const from=audio.volume,start=performance.now();snippetFadeTimer=setInterval(()=>{const ratio=Math.min(1,(performance.now()-start)/duration);audio.volume=from+(target-from)*ratio;if(ratio>=1){clearInterval(snippetFadeTimer);snippetFadeTimer=null;audio.volume=target;done?.();}},24);}
function openSnippetPlayer(source=weeklyDiscoveriesId){
  if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({action:'fragments'})){return;}
  let playlistId=null,title='Фрагменты',tracks=[];
  if(typeof source==='string'){
    playlistId=source;
    const pl=playlistById(playlistId);
    title=pl?.name||'Плейлист';
    tracks=(pl?.trackIds||[]).map(trackById).filter(t=>t&&!isTrackHidden(playlistId,t.id));
  }else if(source&&typeof source==='object'){
    playlistId=source.playlistId||null;
    title=source.title||'Подборка';
    tracks=(Array.isArray(source.tracks)?source.tracks:[]).map(t=>typeof t==='string'?trackById(t):t).filter(Boolean);
  }
  if(!tracks.length){toast('В этой подборке пока нет доступных треков для фрагментов.');return;}
  snippetSession={
    playlistId,
    title,
    customTrackIds:tracks.map(t=>t.id),
    hadTrack:Boolean(activeTrackId&&audio.currentSrc),
    trackId:activeTrackId,
    currentTime:Number.isFinite(audio.currentTime)?audio.currentTime:0,
    wasPlaying:!audio.paused,
    queue:[...queue],
    queueBase:[...queueBase],
    queueIndex,
    queuePlaylistId,
    volume:audio.volume,
    muted:audio.muted
  };
  snippetIndex=Math.max(0,Math.min(tracks.length-1,Number(source?.startIndex)||0));
  $('#snippetVolume').value=String(audio.volume);
  syncSnippetMuteIcon();
  const overlay=$('#snippetPlayer');
  overlay.hidden=false;
  requestAnimationFrame(()=>overlay.classList.add('active'));
  renderSnippetTrack(true);
}
function renderSnippetTrack(autoplay=true){
  if(!snippetSession)return;
  const tracks=getSnippetSessionTracks();
  snippetSession.tracks=tracks.map(t=>t.id);
  if(!tracks.length){toast('В этой подборке не осталось доступных фрагментов.');closeSnippetPlayer();return;}
  snippetIndex=((snippetIndex%tracks.length)+tracks.length)%tracks.length;
  const track=tracks[snippetIndex],duration=Number(track.duration)||24,clipLength=Math.min(24,duration),start=Math.max(0,Math.min(duration-clipLength,duration*.28)),end=start+clipLength,artIndex=(track.art||0)%art.length;
  snippetStart=start;snippetEnd=end;
  const overlay=$('#snippetPlayer'),stage=$('#snippetStage');
  overlay.style.setProperty('--snippet-glow',art[artIndex][1]);
  $('#snippetContext').innerHTML=`<span>${esc(snippetSession.title)}</span><i>·</i><span>ФРАГМЕНТЫ</span><i>·</i><b>${snippetIndex+1} / ${tracks.length}</b>`;
  $('#snippetTitle').textContent=track.title;
  $('#snippetArtTitle').textContent=track.title;
  const artCtx=$('#snippetArtContext');
  if(artCtx)artCtx.textContent=`STEVSMEDIA · ${String(track.releaseTitle||track.album||snippetSession.title).toUpperCase()}`;
  $('#snippetArtistLine').innerHTML=artistLinksHtml(track.artist||'Локальный файл','snippet-artist-link');
  $('#snippetElapsed').textContent='0:00';
  $('#snippetDuration').textContent=formatTime(clipLength);
  $('#snippetProgress').style.width='0%';
  $('#snippetArtwork').style.backgroundImage=track.cover?`url("${esc(track.cover)}")`:`radial-gradient(circle at 65% 25%,${art[artIndex][1]},transparent 42%),linear-gradient(145deg,${art[artIndex][0]},#111214)`;
  $('#snippetBackdrop').style.backgroundImage=track.cover?`linear-gradient(90deg,rgba(6,7,10,.94),rgba(6,7,10,.54)),url("${esc(track.cover)}")`:'';
  $('#snippetTags').innerHTML=trackTags(track).map(tag=>`<span>#${esc(tag.replace(/^#/,'').replace(/\s+/g,''))}</span>`).join('')||'<span>#StevsMedia</span>';

  const artist=String(track.artist||'Локальный файл').split(/,\s*/)[0].trim();
  const prof=findArtistProfile(artist);
  const avatarUrl=prof?.avatar||track.cover||'';
  const following=followedArtists().has(artist);
  const liveListeners=getLiveArtistListeners(artist);
  $('#snippetArtistCard').innerHTML=`<span class="snippet-artist-avatar ${avatarUrl?'has-photo':''}" style="background-image:${avatarUrl?`url("${esc(avatarUrl)}")`:'none'}">${avatarUrl?'':esc(artist.slice(0,1).toUpperCase())}</span><span class="snippet-artist-copy"><span class="snippet-artist-name">${artistLinksHtml(artist,'snippet-artist-link')}</span><small>${esc(formatShortListeners(liveListeners))}</small></span><button type="button" id="snippetFollow" class="snippet-follow-button ${following?'following':''}">${following?'✓ Подписаны':'＋ Подписаться'}</button>`;
  $('#snippetFollow').onclick=e=>{e.stopPropagation();toggleArtistFollow(artist);};

  const isFav=state.favorites.includes(track.id);
  const favBtn=$('#snippetFavorite');
  favBtn.innerHTML=isFav?snippetCheckSvg:snippetPlusSvg;
  favBtn.classList.toggle('saved',isFav);
  favBtn.title=isFav?'Убрать из любимых':'Добавить в любимые';
  favBtn.setAttribute('aria-label',favBtn.title);

  const hideBtn=$('#snippetHide');
  hideBtn.title=snippetSession.playlistId?'Скрыть трек в плейлисте':'Пропустить и убрать из фрагментов';
  hideBtn.setAttribute('aria-label',hideBtn.title);

  syncSnippetPlayIcon();
  stage.classList.remove('leaving');
  stage.classList.add('entering');
  requestAnimationFrame(()=>stage.classList.remove('entering'));
  if(!autoplay)return;
  fadeSnippetAudio(0,110,()=>{
    playTrack(track.id,tracks,false,{
      playlistId:snippetSession.playlistId||undefined,
      startAt:start,
      onReady:()=>{if(snippetSession)fadeSnippetAudio(snippetSession.volume,170);syncSnippetPlayIcon();}
    });
  });
}
function moveSnippet(direction=1){if(!snippetSession)return;const tracks=snippetSession.tracks||[];if(!tracks.length)return;const stage=$('#snippetStage');if(stage.classList.contains('leaving'))return;snippetIndex=(snippetIndex+direction+tracks.length)%tracks.length;stage.classList.add('leaving');clearTimeout(snippetTransitionTimer);snippetTransitionTimer=setTimeout(()=>{if(!snippetSession)return;renderSnippetTrack(true);},130);}
function updateSnippetProgress(){if(!snippetSession||!audio.currentSrc||!Number.isFinite(audio.currentTime))return;const length=Math.max(.1,snippetEnd-snippetStart),elapsed=Math.max(0,Math.min(length,audio.currentTime-snippetStart));$('#snippetElapsed').textContent=formatTime(elapsed);$('#snippetProgress').style.width=`${Math.min(100,elapsed/length*100)}%`;syncSnippetPlayIcon();if(audio.currentTime>=snippetEnd-.04&&!$('#snippetStage').classList.contains('leaving'))moveSnippet(1);}
function closeSnippetPlayer(keepCurrentTrack=false){
  if(!snippetSession){
    const overlay=$('#snippetPlayer');
    if(overlay){overlay.classList.remove('active','playing');overlay.hidden=true;}
    return;
  }
  const session=snippetSession;
  snippetSession=null;
  clearInterval(snippetFadeTimer);snippetFadeTimer=null;
  clearTimeout(snippetTransitionTimer);snippetTransitionTimer=null;
  const overlay=$('#snippetPlayer');
  overlay.classList.remove('active','playing');
  setTimeout(()=>{if(!snippetSession)overlay.hidden=true;},220);
  audio.volume=session.volume;
  audio.muted=session.muted;
  if(keepCurrentTrack){
    renderNowPlaying();
    syncFavoritesButton();
    return;
  }
  if(session.hadTrack){
    const previous=trackById(session.trackId);
    if(previous)playTrack(previous.id,allTracks(),false,{startAt:session.currentTime,autoplay:session.wasPlaying});
    else audio.pause();
  }else{
    audio.pause();audio.removeAttribute('src');audio.load();activeTrackId=null;
    $('#playerTitle').textContent='Твоя музыка ждёт';
    $('#playerArtist').textContent='Выбери трек из медиатеки';
    $('#playerCover').innerHTML='<span>∿</span>';
    renderNowPlaying(null);
  }
  queue=session.queue;queueBase=session.queueBase;queueIndex=session.queueIndex;queuePlaylistId=session.queuePlaylistId;
  renderNowPlaying();syncFavoritesButton();
}
function shareSnippetTrack(){const track=trackById(snippetSession?.tracks?.[snippetIndex]);if(!track)return;const url=location.href.split('#')[0]+`#track-${encodeURIComponent(track.id)}`;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url).then(()=>toast(`Ссылка на «${track.title}» скопирована`)).catch(()=>toast(track.title));else toast(track.title);}
$('#snippetClose')?.addEventListener('click',e=>{e.stopPropagation();closeSnippetPlayer(false);});
$('#snippetListenFull')?.addEventListener('click',e=>{e.stopPropagation();closeSnippetPlayer(true);toast('Трек играет целиком в основном плеере');});
$('#snippetPrevious')?.addEventListener('click',()=>moveSnippet(-1));
$('#snippetNext')?.addEventListener('click',()=>moveSnippet(1));
$('#snippetPlay')?.addEventListener('click',()=>{if(audio.paused)audio.play().then(syncSnippetPlayIcon).catch(()=>toast('Не удалось продолжить фрагмент.'));else{audio.pause();syncSnippetPlayIcon();}});
$('#snippetMute')?.addEventListener('click',()=>{audio.muted=!audio.muted;syncSnippetMuteIcon();});
$('#snippetVolume')?.addEventListener('input',()=>{const value=Number($('#snippetVolume').value);clearInterval(snippetFadeTimer);snippetFadeTimer=null;audio.muted=value===0;audio.volume=value;if(snippetSession){snippetSession.volume=value;snippetSession.muted=audio.muted;}$('#volumeBar').value=String(value);syncSnippetMuteIcon();});
$('#snippetProgressTrack')?.addEventListener('click',e=>{
  if(!snippetSession||!Number.isFinite(snippetStart)||!Number.isFinite(snippetEnd))return;
  const rect=e.currentTarget.getBoundingClientRect();
  const ratio=Math.max(0,Math.min(1,(e.clientX-rect.left)/Math.max(1,rect.width)));
  const targetTime=snippetStart+ratio*(snippetEnd-snippetStart);
  try{audio.currentTime=targetTime;updateSnippetProgress();}catch{}
});
$('#snippetFavorite')?.addEventListener('click',()=>{const id=snippetSession?.tracks?.[snippetIndex];if(id)toggleFavoriteTrack(id);});
$('#snippetHide')?.addEventListener('click',()=>{
  const id=snippetSession?.tracks?.[snippetIndex];
  if(!id||!snippetSession)return;
  if(snippetSession.playlistId){
    setPlaylistTrackHidden(snippetSession.playlistId,id,true);
    toast('Трек скрыт из этого плейлиста');
  }else{
    snippetSession.customTrackIds=(snippetSession.customTrackIds||[]).filter(x=>x!==id);
    toast('Фрагмент пропущен');
    renderSnippetTrack(true);
  }
});
$('#snippetMenu')?.addEventListener('click',event=>{event.stopPropagation();const id=snippetSession?.tracks?.[snippetIndex];if(id)openTrackActionMenu(id,event.currentTarget);});
$('#snippetShare')?.addEventListener('click',shareSnippetTrack);
$('#librarySnippets')?.addEventListener('click',()=>{
  const favTracks=state.favorites.map(trackById).filter(Boolean);
  const pool=favTracks.length?favTracks:allTracks();
  openSnippetPlayer({title:favTracks.length?'Любимые треки':'Медиатека',tracks:pool});
});
$('#snippetPlayer')?.addEventListener('click',e=>{
  if(e.target.closest('[data-artist-name]'))closeSnippetPlayer(true);
});
$('#snippetPlayer')?.addEventListener('wheel',event=>{if(Math.abs(event.deltaY)<20)return;event.preventDefault();const now=Date.now();if(now-snippetLastWheel<480)return;snippetLastWheel=now;moveSnippet(event.deltaY>0?1:-1);},{passive:false});
document.addEventListener('keydown',event=>{if($('#snippetPlayer').hidden)return;if(event.key==='Escape'){if(!$('#trackActionMenu').hidden){closeTrackActionMenu();return;}event.preventDefault();closeSnippetPlayer(false);}else if(event.key===' '&&event.target.id!=='snippetVolume'&&!['INPUT','TEXTAREA','SELECT','BUTTON'].includes(event.target.tagName)){event.preventDefault();$('#snippetPlay').click();}else if(event.key==='ArrowDown'||event.key==='ArrowUp'){if(event.target.id==='snippetVolume')return;event.preventDefault();moveSnippet(event.key==='ArrowDown'?1:-1);}});
audio.addEventListener('timeupdate',updateSnippetProgress);
audio.addEventListener('play',syncSnippetPlayIcon);
audio.addEventListener('pause',syncSnippetPlayIcon);
const BROWSE_GENRE_HUBS=[
  {
    id:'new-releases',tag:'01 / НОВИНКИ',title:'Новые релизы',subtitle:'Свежие альбомы и синглы этого сезона',
    color:'#e15b16',cover:'./assets/covers/bones/2millionblunts.jpg',
    pills:['Все новинки','Синглы','Альбомы','Фонк','Хип-хоп'],
    shelves:[
      {id:'nr-fresh',title:'Главные новинки',subtitle:'Самые свежие релизы в StevsMedia'},
      {id:'nr-albums',title:'Новые альбомы и EP',subtitle:'Полноформатные релизы последних лет'}
    ],
    filter:t=>Number(t.year||0)>=2022
  },
  {
    id:'workout',tag:'02 / СПОРТ',title:'Музыка для тренировок',subtitle:'Бег, спортзал, кардио и максимальный заряд',
    color:'#8f1838',cover:'./assets/station-workout.jpg?v=186',
    pills:['Хип-хоп для тренировок','Бег','Спортзал','Кардио','Силовая','Отдых после тренировки'],
    shelves:[
      {id:'wo-popular',title:'Популярная музыка для тренировок',subtitle:'Плотный бас и энергия для каждого подхода'},
      {id:'wo-running',title:'Бег и кардио',subtitle:'Ровный темп для утренних и ночных пробежек'}
    ],
    filter:t=>/qmiir|phonk|montagem|drift|xavier|bones|trap|sped|bass|rage|turbo/i.test(`${t.title} ${t.artist} ${t.album} ${t.style}`)
  },
  {
    id:'hiphop',tag:'03 / ХИП-ХОП',title:'Хип-хоп',subtitle:'Андеграунд, клауд-рэп и тяжёлый 808',
    color:'#2b6173',cover:'./assets/covers/bones/powder.jpg',
    pills:['Клауд-рэп','Андеграунд','Dark Trap','Коллаборации','Классика 2013–2016'],
    shelves:[
      {id:'hh-top',title:'Хип-хоп и андеграунд',subtitle:'Культовые треки BONES, Xavier Wulf и Chris Travis'},
      {id:'hh-collabs',title:'Громкие фиты и коллаборации',subtitle:'Совместные треки и гостевые куплеты'}
    ],
    filter:t=>/bones|xavier|chris|brevin|eliozie|sesh|rap|hip/i.test(`${t.artist} ${t.album} ${t.style}`)
  },
  {
    id:'gaming',tag:'04 / ГЕЙМИНГ',title:'Для геймеров',subtitle:'Треки для каток, стримов и ночных сессий',
    color:'#c81e5a',cover:'./assets/station-stream.jpg?v=186',
    pills:['Для стрима','Киберспорт','Фонк для каток','Ночной фокус','Спидраны'],
    shelves:[
      {id:'gm-stream',title:'Топ для стримов и игр',subtitle:'Качающие инструменталы и фонк без просадок'},
      {id:'gm-focus',title:'Глубокий фокус и ритм',subtitle:'Музыка на фон для долгих ночных каток'}
    ],
    filter:t=>/qmiir|gta|phonk|hdmi|ctrlaltdelete|sodium|cyber|drift|night|speed/i.test(`${t.title} ${t.artist} ${t.style}`)
  },
  {
    id:'phonk-underground',tag:'05 / PHONK',title:'Фонк и андеграунд',subtitle:'Дрифт-фонк, бразильский фонк и тёмный звук',
    color:'#5b21b6',cover:'./assets/stations/drift-phonk.jpg',
    pills:['Дрифт-фонк','Бразильский фонк','Slowed + Reverb','Ночной драйв','Андеграунд'],
    shelves:[
      {id:'ph-drift',title:'Жёсткий дрифт-фонк',subtitle:'Тяжёлый бас и ночная трасса'},
      {id:'ph-dark',title:'Тёмный андеграунд',subtitle:'Редкий мрачный звук и VHS-эстетика'}
    ],
    filter:t=>/qmiir|phonk|montagem|drift|dark|carcass|cadaver|banshee/i.test(`${t.title} ${t.artist} ${t.album} ${t.style}`)
  },
  {
    id:'mood',tag:'06 / НАСТРОЕНИЕ',title:'Настроение',subtitle:'Ночной вайб, дождь за окном и спокойный ритм',
    color:'#b81d66',cover:'./assets/station-vibe.jpg?v=186',
    pills:['Для вайба','Ночной драйв','Дождь и город','Меланхолия','Спокойствие'],
    shelves:[
      {id:'md-vibe',title:'Атмосферный вайб',subtitle:'Тёплый лоу-фай и ночная лирика'},
      {id:'md-chill',title:'Для отдыха и перезагрузки',subtitle:'Мягкий звук без лишнего шума'}
    ],
    filter:t=>/slowed|burden|inlovingmemory|withered|dream|rain|night|chill|smoke|acoustic/i.test(`${t.title} ${t.album} ${t.style}`)
  },
  {
    id:'charts',tag:'07 / ЧАРТЫ',title:'Чарты',subtitle:'Самые прослушиваемые треки каталога StevsMedia',
    color:'#6d4c9f',cover:'./assets/artists/qmiir-avatar.jpg',
    pills:['Топ-50 StevsMedia','Вирусные хиты','Самые любимые','В тренде'],
    shelves:[
      {id:'ch-top',title:'Главные хиты чарта',subtitle:'Треки с максимальным числом прослушиваний'},
      {id:'ch-viral',title:'Вирусные треки и ремиксы',subtitle:'Самые популярные версии и хиты'}
    ],
    filter:()=>true,
    sort:(a,b)=>(Number(b.plays||0)-Number(a.plays||0))
  },
  {
    id:'dance',tag:'08 / DANCE',title:'Dance и Электроника',subtitle:'Скоростные биты, фанк и ночные сеты',
    color:'#256a82',cover:'./assets/stations/night-drive.jpg',
    pills:['Фанк','Брейкбит','Электроника','Ночной сет','Спид-ап'],
    shelves:[
      {id:'dn-club',title:'Ночной танцпол',subtitle:'Ритмичные электронные и фанк-треки'},
      {id:'dn-speed',title:'Высокий BPM',subtitle:'Максимальный темп и энергия'}
    ],
    filter:t=>/qmiir|montagem|funk|dance|sped|remix|bass|club|electro/i.test(`${t.title} ${t.artist} ${t.style}`)
  },
  {
    id:'rock',tag:'09 / РОК',title:'Рок и Гранж',subtitle:'Гитары, перегруз и сырая энергия андеграунда',
    color:'#0e6b4e',cover:'./assets/covers/bones/carcass.jpg',
    pills:['Гранж','Гитарный андеграунд','Пост-панк','Акустика','Тёмный рок'],
    shelves:[
      {id:'rk-grunge',title:'Гитарный андеграунд',subtitle:'Сырые риффы и мрачный вокал'},
      {id:'rk-acoustic',title:'Акустика и струны',subtitle:'Тихие гитарные композиции'}
    ],
    filter:t=>/burden|carcass|garbage|rotten|skinny|withered|rock|guitar|grunge/i.test(`${t.title} ${t.album} ${t.style}`)
  },
  {
    id:'indie',tag:'10 / ИНДИ',title:'Инди и Лоу-фай',subtitle:'Камерное звучание, кассетный шум и мягкий бас',
    color:'#c8232c',cover:'./assets/station-chill.jpg?v=186',
    pills:['Лоу-фай','Кассетный звук','Для учёбы','Вечерний чилл','Атмосфера'],
    shelves:[
      {id:'in-lofi',title:'Лоу-фай и VHS-эстетика',subtitle:'Уютная кассетная атмосфера и мягкий ритм'},
      {id:'in-study',title:'Для работы и фокуса',subtitle:'Спокойный фон без отвлечений'}
    ],
    filter:t=>/burden|inlovingmemory|americansweetheart|withered|jonespeak|remnants|deadboy|2013|2014|2015/i.test(`${t.album||''} ${t.title||''} ${t.year||''}`)
  },
  {
    id:'recommendations',tag:'11 / ДЛЯ ТЕБЯ',title:'Рекомендации',subtitle:'Умные подборки на основе твоей медиатеки',
    color:'#7c3f8a',cover:'./assets/weekly-discoveries-cover.jpg',
    pills:['По интересам','Новые имена','Похожее на любимое','Весь каталог'],
    shelves:[
      {id:'rc-taste',title:'Подобрано под твой вкус',subtitle:'Подборки на базе прослушиваний и лайков'},
      {id:'rc-all',title:'Классика каталога',subtitle:'Лучшие треки из всей коллекции StevsMedia'}
    ],
    filter:()=>true
  },
  {
    id:'pop',tag:'12 / ПОП',title:'Поп и Мелодика',subtitle:'Запоминающиеся припевы и чистые мелодии',
    color:'#38758f',cover:'./assets/covers/bones/caves.jpg',
    pills:['Мелодичный хип-хоп','Новые хиты','Лёгкий вайб','Для дороги'],
    shelves:[
      {id:'pp-melodic',title:'Мелодичные хиты',subtitle:'Лёгкий и запоминающийся звук на каждый день'},
      {id:'pp-road',title:'В дорогу',subtitle:'Идеальные треки для трассы и города'}
    ],
    filter:t=>/inlovingmemory|americansweetheart|caves|tiki|sonne|melod|love|heart|sky/i.test(`${t.title} ${t.album} ${t.style}`)
  }
];

function buildGenreShelfPlaylists(cat,allPool){
  let matched=allPool.filter(t=>!t.isAutoVersion&&cat.filter(t));
  if(typeof cat.sort==='function')matched=[...matched].sort(cat.sort);
  if(matched.length<20){
    const seen=new Set(matched.map(t=>t.id));
    for(const t of allPool){
      if(!t.isAutoVersion&&!seen.has(t.id)){matched.push(t);seen.add(t.id);}
      if(matched.length>=60)break;
    }
  }
  const templates=[
    {suffix:'hits',name:`${cat.title} · Главное`,sub:'Топовые треки подборки',offset:0},
    {suffix:'drive',name:`${cat.pills[0]||cat.title}`,sub:`Ритм и атмосфера · ${cat.title}`,offset:8},
    {suffix:'deep',name:`${cat.pills[1]||'Глубокий звук'}`,sub:'Отобранные треки без повторов',offset:16},
    {suffix:'mix',name:`${cat.pills[2]||'Подборка StevsMedia'}`,sub:'Обновляемый микс категории',offset:24},
    {suffix:'late',name:`${cat.pills[3]||'Ночной сет'}`,sub:'Лучшее для позднего вечера',offset:32},
    {suffix:'essentials',name:`${cat.title} · Essentials`,sub:'Ключевые релизы и классика',offset:4}
  ];
  const usedCovers=new Set();
  return templates.map((tpl,idx)=>{
    const slice=matched.slice(tpl.offset,tpl.offset+25);
    const list=slice.length>=8?slice:matched.slice(0,25);
    const cov=list.find(t=>t.cover&&!usedCovers.has(t.cover))?.cover||cat.cover;
    if(cov)usedCovers.add(cov);
    return {
      id:`genre-pl:${cat.id}:${tpl.suffix}`,
      name:tpl.name,
      subtitle:`${trackCountLabel(list.length)} · ${tpl.sub}`,
      description:`${cat.title} — ${tpl.sub}`,
      durationLabel:formatTotalDuration(list),
      cover:cov,
      banner:cat.cover,
      art:idx%art.length,
      trackIds:list.map(t=>t.id),
      synthetic:true,
      station:true
    };
  });
}

function buildGenrePlaylistById(rawId){
  const parts=String(rawId||'').split(':');
  if(parts.length<3||parts[0]!=='genre-pl')return null;
  const cat=BROWSE_GENRE_HUBS.find(c=>c.id===parts[1]);
  if(!cat)return null;
  const allPool=allTracks();
  return buildGenreShelfPlaylists(cat,allPool).find(p=>p.id===rawId)||null;
}

function renderBrowse(){
  const grid=$('#browseGrid'),results=$('#browseResults'),titleBox=$('#browsePageTitle');
  if(!grid||!results)return;
  const allPool=allTracks();
  grid.hidden=false;
  results.hidden=true;
  results.innerHTML='';
  if(titleBox)titleBox.hidden=false;
  grid.innerHTML=BROWSE_GENRE_HUBS.map(cat=>{
    const count=Math.max(20,allPool.filter(t=>!t.isAutoVersion&&cat.filter(t)).length);
    return `<button type="button" class="vinyl-genre-card" data-browse-cat="${esc(cat.id)}" style="--genre-accent:${cat.color}">
      <div class="vinyl-stage" aria-hidden="true">
        <span class="vinyl-disc"><i class="vinyl-label">SM</i></span>
        <span class="vinyl-sleeve" style="background-image:url('${esc(cat.cover)}')"></span>
      </div>
      <div class="vinyl-copy">
        <span class="vinyl-tag">${esc(cat.tag)}</span>
        <b>${esc(cat.title)}</b>
        <small>${esc(cat.subtitle)} · ${trackCountLabel(count)}</small>
      </div>
    </button>`;
  }).join('');
  $$('[data-browse-cat]',grid).forEach(btn=>btn.onclick=()=>{
    const cat=BROWSE_GENRE_HUBS.find(c=>c.id===btn.dataset.browseCat);
    if(!cat)return;
    openBrowseGenreHub(cat);
  });
}

function openBrowseGenreHub(cat,activePillIdx=-1){
  const grid=$('#browseGrid'),results=$('#browseResults'),titleBox=$('#browsePageTitle');
  if(!grid||!results||!cat)return;
  const allPool=allTracks();
  let tracks=allPool.filter(t=>!t.isAutoVersion&&cat.filter(t));
  if(typeof cat.sort==='function')tracks=[...tracks].sort(cat.sort);
  if(tracks.length<24){
    const seen=new Set(tracks.map(t=>t.id));
    for(const t of allPool){if(!t.isAutoVersion&&!seen.has(t.id)){tracks.push(t);seen.add(t.id);}if(tracks.length>=40)break;}
  }
  const shelfPlaylists=buildGenreShelfPlaylists(cat,allPool);
  const pillLabel=activePillIdx>=0?cat.pills[activePillIdx]:'';
  const shelfA=shelfPlaylists.slice(0,4);
  const shelfB=shelfPlaylists.slice(2,6);
  const shelfCardsHtml=list=>list.map(p=>`
    <article class="quick-card genre-hub-card" data-card-id="${esc(p.id)}">
      <button type="button" class="quick-card-open" data-open-genre-pl="${esc(p.id)}" aria-label="Открыть ${esc(p.name)}">
        <span class="quick-art" style="background-image:url('${esc(p.cover)}');background-size:cover;background-position:center">
          <span class="tile-brand">SM</span>
        </span>
        <b>${esc(p.name)}</b>
        <small>${esc(p.subtitle)}</small>
      </button>
      <button type="button" class="quick-play" data-play-genre-pl="${esc(p.id)}" aria-label="Слушать ${esc(p.name)}">${playIconSvg}</button>
    </article>`).join('');

  grid.hidden=true;
  if(titleBox)titleBox.hidden=true;
  results.hidden=false;
  results.innerHTML=`
    <div class="genre-hub-shell" style="--hub-color:${cat.color}">
      <section class="genre-hub-hero">
        <div class="genre-hub-hero-bg" style="background-image:url('${esc(cat.cover)}')" aria-hidden="true"></div>
        <div class="genre-hub-hero-top">
          <button type="button" class="genre-hub-back" id="browseBackBtn">← Все категории</button>
          <div class="genre-hub-hero-actions">
            <button type="button" class="control-button spotify-tb-icon offline-dl-btn" id="browseDownloadCat" title="Скачать подборку офлайн" aria-label="Скачать подборку офлайн">${downloadIconSvg}</button>
            <span class="offline-progress-label" id="browseOfflineProgress" hidden></span>
            <button type="button" class="large-play" id="browsePlayCat" aria-label="Слушать категорию">${playIconSvg}</button>
          </div>
        </div>
        <div class="genre-hub-hero-copy">
          <span class="genre-hub-tag">${esc(cat.tag)}</span>
          <h1>${esc(cat.title)}</h1>
          <p>${esc(pillLabel?`${cat.subtitle} · Фильтр: ${pillLabel}`:cat.subtitle)}</p>
        </div>
      </section>

      <div class="genre-hub-pills" role="tablist" aria-label="Подкатегории">
        ${cat.pills.map((pill,i)=>`<button type="button" class="genre-hub-pill ${activePillIdx===i?'active':''}" data-hub-pill="${i}">${esc(pill)} <span>›</span></button>`).join('')}
      </div>

      <section class="genre-hub-shelf">
        <div class="section-heading">
          <h2>${esc(cat.shelves[0]?.title||cat.title)}</h2>
        </div>
        <div class="genre-hub-rail">${shelfCardsHtml(shelfA)}</div>
      </section>

      <section class="genre-hub-shelf">
        <div class="section-heading">
          <h2>${esc(cat.shelves[1]?.title||'Популярные подборки')}</h2>
        </div>
        <div class="genre-hub-rail">${shelfCardsHtml(shelfB)}</div>
      </section>

      <section class="genre-hub-tracks">
        <div class="section-heading">
          <h2>Популярные треки · ${esc(pillLabel||cat.title)}</h2>
        </div>
        <div class="track-table-head"><span>#</span><span>Название</span><span>Альбом</span><span>Длительность</span><span></span></div>
        <div class="browse-cat-rows">${tracks.slice(0,25).map((t,i)=>row(t,i,{favoriteButton:true})).join('')}</div>
      </section>
    </div>`;

  $('#browseBackBtn').onclick=()=>renderBrowse();
  $('#browsePlayCat').onclick=()=>{if(tracks.length)playTrack(tracks[0].id,tracks);};
  syncCollectionOfflineBtn($('#browseDownloadCat'),tracks.slice(0,25));
  $('#browseDownloadCat').onclick=()=>toggleCollectionOffline(tracks.slice(0,25),$('#browseDownloadCat'),$('#browseOfflineProgress'));
  results.querySelectorAll('[data-hub-pill]').forEach(pBtn=>pBtn.onclick=()=>{
    const idx=Number(pBtn.dataset.hubPill);
    openBrowseGenreHub(cat,activePillIdx===idx?-1:idx);
  });
  results.querySelectorAll('[data-open-genre-pl]').forEach(b=>b.onclick=()=>{
    openPlaylistId=b.dataset.openGenrePl;
    setPage('playlist');
  });
  results.querySelectorAll('[data-play-genre-pl]').forEach(b=>b.onclick=ev=>{
    ev.stopPropagation();
    const pl=buildGenrePlaylistById(b.dataset.playGenrePl);
    const list=(pl?.trackIds||[]).map(trackById).filter(Boolean);
    if(list.length)toggleContextPlayback(list,{playlistId:pl.id,contextKey:`playlist:${pl.id}`,sourceLabel:pl.name});
  });
  $$('[data-play-track]',results).forEach(b=>b.onclick=()=>playOrToggle(b.dataset.playTrack,tracks));
  $$('[data-add-track]',results).forEach(b=>b.onclick=()=>openAddTrackDialog(b.dataset.addTrack));
  $$('[data-toggle-favorite]',results).forEach(b=>b.onclick=()=>{toggleFavoriteTrack(b.dataset.toggleFavorite);});
  $$('[data-download-track]',results).forEach(b=>b.onclick=()=>downloadTrack(b.dataset.downloadTrack));
  $$('[data-rights-track]',results).forEach(b=>b.onclick=()=>openRightsForTrack(b.dataset.rightsTrack));
  syncAllContextPlayButtons();
}
function renderQuickAccess(){const box=$('#quickAccessGrid');if(!box)return;const favorites=state.favorites.map(trackById).filter(Boolean);const favoriteCard=favorites.length?`<article class="quick-access-card favorite-access"><button class="quick-access-main" data-page="library"><span class="quick-access-cover favorite-access-cover">♥</span><span class="quick-access-copy"><b>Любимые треки</b><small>${favorites.length} сохранено</small></span></button><button class="quick-access-play" data-quick-favorites aria-label="Слушать любимые треки">▶</button></article>`:'';const weekly=buildWeeklyDiscoveriesPlaylist(),weeklyCover=weekly.cover||weekly.trackIds.map(trackById).find(Boolean)?.cover||'';const weeklyCard=isWeeklySaved()?`<article class="quick-access-card user-playlist-access"><button class="quick-access-main" data-open-user-playlist="${weeklyDiscoveriesId}"><span class="quick-access-cover" style="background-image:url('${esc(weeklyCover)}')">${weeklyCover?'':'✳'}</span><span class="quick-access-copy"><b>Открытия недели</b><small>${trackCountLabel(weekly.trackIds.length)}</small></span></button><button class="quick-access-play" data-play-user-playlist="${weeklyDiscoveriesId}" aria-label="Слушать Открытия недели">▶</button></article>`:'';const radar=buildReleaseRadarPlaylist(),radarCover=radar.cover||releaseRadarCover;const radarCard=isRadarSaved()?`<article class="quick-access-card user-playlist-access"><button class="quick-access-main" data-open-user-playlist="${releaseRadarId}"><span class="quick-access-cover" style="background-image:url('${esc(radarCover)}')"></span><span class="quick-access-copy"><b>Радар новинок</b><small>${trackCountLabel(radar.trackIds.length)}</small></span></button><button class="quick-access-play" data-play-user-playlist="${releaseRadarId}" aria-label="Слушать Радар новинок">▶</button></article>`:'';const playlistCards=state.playlists.map((playlist,index)=>{const tracks=(playlist.trackIds||[]).map(trackById).filter(Boolean),first=tracks[0],coverStyle=first?.cover?`background-image:url('${esc(first.cover)}')`:`background:radial-gradient(circle at 70% 20%,${art[index%art.length][1]},transparent 40%),linear-gradient(145deg,${art[index%art.length][0]},#111214)`;return `<article class="quick-access-card user-playlist-access"><button class="quick-access-main" data-open-user-playlist="${esc(playlist.id)}"><span class="quick-access-cover" style="${coverStyle}">${first?.cover?'':art[index%art.length][2]}</span><span class="quick-access-copy"><b>${esc(playlist.name)}</b><small>${trackCountLabel(tracks.length)}</small></span></button><button class="quick-access-play" data-play-user-playlist="${esc(playlist.id)}" aria-label="Слушать ${esc(playlist.name)}">▶</button></article>`;}).join('');box.innerHTML=favoriteCard+weeklyCard+radarCard+playlistCards;const favPageBtn=box.querySelector('[data-page="library"]');if(favPageBtn)favPageBtn.onclick=()=>setPage('library');const favPlayBtn=box.querySelector('[data-quick-favorites]');if(favPlayBtn)favPlayBtn.onclick=()=>{if(favorites.length)toggleContextPlayback(favorites,{contextKey:'favorites',sourceLabel:'Любимые треки'});else setPage('library');};box.querySelectorAll('[data-open-user-playlist]').forEach(button=>button.onclick=()=>{openPlaylistId=button.dataset.openUserPlaylist;setPage('playlist');});box.querySelectorAll('[data-play-user-playlist]').forEach(button=>button.onclick=()=>{const playlist=playlistById(button.dataset.playUserPlaylist),tracks=(playlist?.trackIds||[]).map(trackById).filter(t=>t&&!isTrackHidden(playlist.id,t.id));if(tracks.length)toggleContextPlayback(tracks,{playlistId:playlist.id,contextKey:`playlist:${playlist.id}`,sourceLabel:playlist.name});else{openPlaylistId=playlist?.id;setPage('playlist');}});syncAllContextPlayButtons();}
function getGroupedHomeReleases(tracks=allTracks()){
  const map=new Map();
  for(const t of tracks){
    const key=t.releaseKey||String(t.releaseTitle||t.album||t.title||'').trim().toLowerCase();
    if(!key)continue;
    if(!map.has(key)){
      map.set(key,{
        key,
        seed:t,
        title:t.releaseTitle||t.album||t.title,
        artist:t.artist||'StevsMedia',
        cover:t.cover||'',
        year:Number(t.year)||0,
        art:t.art??0,
        totalPlays:0,
        bestRank:9999,
        tracks:[]
      });
    }
    const g=map.get(key);
    g.tracks.push(t);
    g.totalPlays+=Number(t.plays)||0;
    if(Number(t.year)>g.year)g.year=Number(t.year);
    if(!g.cover&&t.cover)g.cover=t.cover;
    if(Number.isFinite(Number(t.catalogRank))&&Number(t.catalogRank)<g.bestRank){
      g.bestRank=Number(t.catalogRank);
      g.seed=t;
    }
  }
  return [...map.values()];
}
function getAllHomeArtists(){
  const profiles=window.STEVSMEDIA_ARTIST_PROFILES||{};
  const catalog=allTracks();
  const artistMap=new Map();
  for(const [name,prof] of Object.entries(profiles)){
    const tracks=catalog.filter(t=>String(t.artist||'').split(/,\s*/).map(s=>s.trim().toLowerCase()).includes(name.toLowerCase()));
    if(!tracks.length)continue;
    artistMap.set(name.toLowerCase(),{
      name:prof.name||name,
      avatar:prof.avatar||tracks[0]?.cover||'',
      verified:Boolean(prof.verified),
      tracks
    });
  }
  for(const t of catalog){
    const primary=String(t.artist||'').split(/,\s*/)[0].trim();
    if(!primary||primary==='Локальный файл'||primary==='Исполнитель не указан')continue;
    const key=primary.toLowerCase();
    if(!artistMap.has(key)){
      const tracks=catalog.filter(x=>String(x.artist||'').split(/,\s*/).map(s=>s.trim().toLowerCase()).includes(key));
      artistMap.set(key,{
        name:primary,
        avatar:tracks.find(x=>x.cover)?.cover||'',
        verified:false,
        tracks
      });
    }
  }
  return [...artistMap.values()].sort((a,b)=>{
    if(a.name==='BONES')return -1;
    if(b.name==='BONES')return 1;
    if(a.verified!==b.verified)return a.verified?-1:1;
    return b.tracks.length-a.tracks.length;
  });
}
const tasteSignalsKey='stevsmedia-taste-signals-v1';
const globalHomeFeedStorageKey='stevsmedia-global-home-feed-v1';
let globalHomeFeedCache=(()=>{
  try{
    const raw=JSON.parse(localStorage.getItem(globalHomeFeedStorageKey)||'null');
    return raw&&typeof raw==='object'?raw:null;
  }catch{return null;}
})();
let _homeFeedSyncPromise=null;
let _homeFeedDebounce=null;
let _lastHomeFeedSig='';

function getStoredTasteSignals(){
  try{
    const raw=JSON.parse(localStorage.getItem(tasteSignalsKey)||'null');
    if(raw&&typeof raw==='object'){
      return {
        artists:raw.artists&&typeof raw.artists==='object'?raw.artists:{},
        queries:Array.isArray(raw.queries)?raw.queries:[]
      };
    }
  }catch{}
  return {artists:{},queries:[]};
}

function recordTasteSignal({artist='',query='',weight=2.2}={}){
  try{
    const sig=getStoredTasteSignals();
    let changed=false;
    if(artist){
      String(artist).split(/,\s*/).map(s=>s.trim()).filter(s=>s.length>=2&&!/^(stevsmedia|telegram|unknown artist|локальный файл|исполнитель не указан)$/i.test(s)).forEach(name=>{
        const cur=Number(sig.artists[name])||0;
        sig.artists[name]=Math.min(120,cur+Number(weight||2));
        changed=true;
      });
      const entries=Object.entries(sig.artists).sort((a,b)=>b[1]-a[1]).slice(0,36);
      sig.artists=Object.fromEntries(entries);
    }
    const cleanQ=String(query||'').trim();
    if(cleanQ.length>=2&&cleanQ.length<=48){
      sig.queries=[cleanQ,...sig.queries.filter(x=>x.toLowerCase()!==cleanQ.toLowerCase())].slice(0,14);
      changed=true;
    }
    if(changed){
      localStorage.setItem(tasteSignalsKey,JSON.stringify(sig));
      scheduleHomeFeedRefresh(false);
    }
  }catch{}
}

function scheduleHomeFeedRefresh(force=false){
  clearTimeout(_homeFeedDebounce);
  _homeFeedDebounce=setTimeout(()=>{
    void syncGlobalHomeFeed(force);
  },1400);
}

async function syncGlobalHomeFeed(force=false){
  if(_homeFeedSyncPromise&&!force)return _homeFeedSyncPromise;
  const run=(async()=>{
    const apiBase=await resolveGlobalMusicApiBase();
    if(!apiBase)return null;
    const taste=collectUserTasteProfile();
    const sigObj=getStoredTasteSignals();
    const seedArtists=[...taste.artistWeights.entries()]
      .sort((a,b)=>b[1]-a[1])
      .map(([name])=>name)
      .filter(s=>s&&s.length>=2&&!/^(stevsmedia|telegram|unknown artist|локальный файл|исполнитель не указан)$/i.test(s))
      .slice(0,8);
    const searchQueries=(sigObj.queries||[]).slice(0,6);
    const excludeIds=[...taste.excluded].slice(0,200);
    const sig=`${seedArtists.slice(0,5).join('|')}::${searchQueries.slice(0,4).join('|')}`;
    if(!force&&globalHomeFeedCache&&_lastHomeFeedSig===sig&&(Date.now()-(Number(globalHomeFeedCache.generatedAt)||0))<10*60*1000){
      return globalHomeFeedCache;
    }
    try{
      const r=await fetch(`${apiBase}/api/music/home-feed`,{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({seedArtists,searchQueries,excludeIds})
      });
      if(!r.ok)return globalHomeFeedCache;
      const d=await r.json().catch(()=>null);
      if(!d?.ok)return globalHomeFeedCache;
      const regBecause=(d.becauseYouListened?.tracks||[]).map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
      const regToday=(d.listenToday||[]).map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
      persistGlobalRecTracks([...regBecause,...regToday]);
      const normalized={
        personalized:Boolean(d.personalized),
        seeds:Array.isArray(d.seeds)?d.seeds:[],
        artists:Array.isArray(d.artists)?d.artists:[],
        newReleases:Array.isArray(d.newReleases)?d.newReleases:[],
        popularAlbums:Array.isArray(d.popularAlbums)?d.popularAlbums:[],
        becauseYouListened:d.becauseYouListened&&regBecause.length
          ? {...d.becauseYouListened,tracks:regBecause}
          : null,
        listenToday:regToday,
        generatedAt:Date.now()
      };
      globalHomeFeedCache=normalized;
      _lastHomeFeedSig=sig;
      try{
        localStorage.setItem(globalHomeFeedStorageKey,JSON.stringify({
          ...normalized,
          becauseYouListened:normalized.becauseYouListened
            ? {...normalized.becauseYouListened,trackIds:regBecause.map(t=>t.id),tracks:undefined}
            : null,
          listenTodayIds:regToday.map(t=>t.id),
          listenToday:undefined
        }));
      }catch{}
      renderHomeDynamicPills();
      renderHomeJumpBackGrid();
      renderHomeArtists();
      renderHomeBecauseYouListened();
      renderHomeListenToday();
      renderHomeRails(true);
      return normalized;
    }catch{
      return globalHomeFeedCache;
    }
  })();
  _homeFeedSyncPromise=run;
  try{return await run;}finally{if(_homeFeedSyncPromise===run)_homeFeedSyncPromise=null;}
}
window.stevsSyncGlobalHomeFeed=syncGlobalHomeFeed;

function getHydratedHomeFeed(){
  const f=globalHomeFeedCache;
  if(!f)return null;
  const becauseTracks=Array.isArray(f.becauseYouListened?.tracks)
    ? f.becauseYouListened.tracks
    : (Array.isArray(f.becauseYouListened?.trackIds)?f.becauseYouListened.trackIds.map(trackById).filter(Boolean):[]);
  const todayTracks=Array.isArray(f.listenToday)
    ? f.listenToday
    : (Array.isArray(f.listenTodayIds)?f.listenTodayIds.map(trackById).filter(Boolean):[]);
  return {
    ...f,
    becauseYouListened:f.becauseYouListened&&becauseTracks.length?{...f.becauseYouListened,tracks:becauseTracks}:null,
    listenToday:todayTracks
  };
}

function renderHomeDynamicPills(){
  const box=$('#homeDynamicPills');
  if(!box)return;
  const feed=getHydratedHomeFeed();
  const topArtists=(feed?.artists||[]).slice(0,3);
  const pills=[
    {label:'Радар новинок',open:'playlist:release-radar'},
    {label:'Открытия недели',open:'playlist:weekly-discoveries'},
    ...topArtists.map(a=>({label:a.name,artist:a.name,globalId:a.id}))
  ];
  box.innerHTML=pills.map(p=>p.artist
    ? `<button type="button" class="home-curated-pill home-nav-pill" data-dyn-artist="${esc(p.artist)}" data-dyn-artist-id="${esc(p.globalId||'')}">${esc(p.label)}</button>`
    : `<button type="button" class="home-curated-pill home-nav-pill" data-home-open="${esc(p.open)}">${esc(p.label)}</button>`
  ).join('');
  box.querySelectorAll('[data-home-open]').forEach(btn=>btn.onclick=()=>openHomeTarget(btn.dataset.homeOpen));
  box.querySelectorAll('[data-dyn-artist]').forEach(btn=>btn.onclick=()=>openArtist(btn.dataset.dynArtist,{globalArtistId:btn.dataset.dynArtistId}));
}

function renderHomeJumpBackGrid(){
  const sec=$('#homeJumpBackSection');
  const grid=$('#homeJumpBackGrid');
  if(!sec||!grid)return;
  if(!isUserAuthedForViews()){
    sec.hidden=true;
    return;
  }
  const tiles=[];
  const favTracks=state.favorites.map(trackById).filter(Boolean);
  if(favTracks.length){
    tiles.push({id:'jb-fav',kind:'favorites',title:'Любимые треки',cover:'./assets/favorites-cover.jpg',tint:'#7c3aed'});
  }
  const radar=buildReleaseRadarPlaylist();
  if(radar?.trackIds?.length){
    tiles.push({id:`jb-${releaseRadarId}`,kind:'playlist',playlistId:releaseRadarId,title:'Радар новинок',cover:releaseRadarCover,tint:'#0284c7'});
  }
  const weekly=buildWeeklyDiscoveriesPlaylist();
  if(weekly?.trackIds?.length){
    tiles.push({id:`jb-${weeklyDiscoveriesId}`,kind:'playlist',playlistId:weeklyDiscoveriesId,title:'Открытия недели',cover:weeklyDiscoveriesCover,tint:'#e11d48'});
  }
  if(isTelegramAccountLinked()&&isTelegramSaved()&&getTelegramDownloads().length){
    tiles.push({id:`jb-${telegramDownloadsId}`,kind:'playlist',playlistId:telegramDownloadsId,title:'Плейлист Telegram',cover:telegramPlaylistCover,tint:'#229ED9'});
  }
  for(const pl of [...state.playlists].reverse().slice(0,3)){
    if(tiles.length>=8)break;
    const first=(pl.trackIds||[]).map(trackById).find(t=>t?.cover);
    tiles.push({id:`jb-pl-${pl.id}`,kind:'playlist',playlistId:pl.id,title:pl.name,cover:first?.cover||'',tint:'#4f46e5'});
  }
  const feed=getHydratedHomeFeed();
  for(const a of (feed?.artists||[]).slice(0,5)){
    if(tiles.length>=8)break;
    if(tiles.some(x=>x.title.toLowerCase()===String(a.name||'').toLowerCase()))continue;
    tiles.push({id:`jb-art-${a.id||a.name}`,kind:'artist',artistName:a.name,globalArtistId:a.id||'',title:a.name,cover:a.avatar||'',tint:'#be123c'});
  }
  if(tiles.length<2){sec.hidden=true;return;}
  sec.hidden=false;
  grid.innerHTML=tiles.slice(0,8).map((tile,i)=>{
    const pal=art[i%art.length]||art[0];
    const covStyle=tile.cover
      ? `background-image:url('${esc(tile.cover)}')`
      : `background:linear-gradient(135deg,${pal[0]},${pal[1]})`;
    return `<article class="home-jumpback-tile" data-jb-tint="${esc(tile.tint||pal[1])}">
      <button type="button" class="home-jumpback-main" data-jb-idx="${i}" aria-label="Открыть ${esc(tile.title)}">
        <span class="home-jumpback-art" style="${covStyle}">${tile.cover?'':`<span>${esc(tile.title.slice(0,1).toUpperCase())}</span>`}</span>
        <span class="home-jumpback-title">${esc(tile.title)}</span>
      </button>
      <button type="button" class="home-jumpback-play" data-jb-play="${i}" aria-label="Слушать ${esc(tile.title)}">${playIconSvg}</button>
    </article>`;
  }).join('');

  grid.querySelectorAll('.home-jumpback-tile').forEach(el=>{
    el.addEventListener('mouseenter',()=>{
      const tint=el.dataset.jbTint;
      if(tint)document.documentElement.style.setProperty('--home-jump-tint',tint);
      $('#page-home')?.classList.add('has-jump-tint');
    });
    el.addEventListener('mouseleave',()=>{
      $('#page-home')?.classList.remove('has-jump-tint');
    });
  });

  grid.querySelectorAll('[data-jb-idx]').forEach(btn=>btn.onclick=()=>{
    const tile=tiles[Number(btn.dataset.jbIdx)];
    if(!tile)return;
    if(tile.kind==='favorites')setPage('library');
    else if(tile.kind==='playlist'){openPlaylistId=tile.playlistId;setPage('playlist');}
    else if(tile.kind==='artist'){openArtist(tile.artistName,{globalArtistId:tile.globalArtistId});}
  });
  grid.querySelectorAll('[data-jb-play]').forEach(btn=>btn.onclick=async ev=>{
    ev.stopPropagation();
    const tile=tiles[Number(btn.dataset.jbPlay)];
    if(!tile)return;
    if(tile.kind==='favorites'){
      const list=state.favorites.map(trackById).filter(Boolean);
      if(list.length)toggleContextPlayback(list,{contextKey:'favorites',sourceLabel:'Любимые треки'});
    }else if(tile.kind==='playlist'){
      const pl=playlistById(tile.playlistId);
      const list=(pl?.trackIds||[]).map(trackById).filter(Boolean);
      if(list.length)toggleContextPlayback(list,{playlistId:pl.id,contextKey:`playlist:${pl.id}`,sourceLabel:pl.name});
      else{openPlaylistId=tile.playlistId;setPage('playlist');}
    }else if(tile.kind==='artist'){
      await playGlobalOrLocalArtist(tile.artistName,tile.globalArtistId);
    }
  });
}

async function playGlobalOrLocalArtist(name,globalId=''){
  if(!name)return;
  const gData=await fetchGlobalArtist(name,globalId);
  if(gData?.topTracks?.length){
    toggleContextPlayback(gData.topTracks,{artist:gData.artist?.name||name,contextKey:`artist:${String(gData.artist?.name||name).toLowerCase()}`,sourceLabel:`${gData.artist?.name||name} · Популярное`});
    return;
  }
  const local=allTracks().filter(t=>String(t.artist||'').split(/,\s*/).some(a=>a.trim().toLowerCase()===name.toLowerCase()));
  if(local.length){
    toggleContextPlayback(local,{artist:name,contextKey:`artist:${name.toLowerCase()}`,sourceLabel:`${name} · Популярное`});
  }else{
    openArtist(name,{globalArtistId:globalId});
  }
}

async function playGlobalAlbumById(albumId,fallbackTitle='Альбом'){
  if(!albumId)return;
  const data=await fetchGlobalAlbum(albumId);
  if(data?.tracks?.length){
    toggleContextPlayback(data.tracks,{contextKey:`dz-album:${albumId}`,sourceLabel:data.album?.title||fallbackTitle});
  }else{
    openGlobalAlbum(albumId);
  }
}

function renderArtistCardsMarkup(artists){
  return artists.map((a,i)=>{
    const palette=art[i%art.length]||art[0];
    const bgStyle=a.avatar
      ? `background-image:url('${esc(a.avatar)}')`
      : `background:radial-gradient(circle at 65% 25%,${palette[1]},transparent 48%),linear-gradient(145deg,${palette[0]},#101114)`;
    const verifiedBadge=a.verified?'<span class="home-artist-verified" title="Подтверждённый исполнитель" aria-label="Подтверждённый исполнитель">✓</span>':'';
    const roleSub=a.monthlyListeners
      ? `Исполнитель · ${formatShortListeners(a.monthlyListeners).replace(' за месяц','')}`
      : a.tracks?.length
        ? `Исполнитель · ${trackCountLabel(a.tracks.length)}`
        : 'Исполнитель';
    return `<article class="home-artist-card">
      <button type="button" class="home-artist-open" data-home-artist-open="${esc(a.name)}" data-home-artist-gid="${esc(a.id||'')}" aria-label="Открыть исполнителя ${esc(a.name)}">
        <span class="home-artist-avatar-wrap">
          <span class="home-artist-avatar" style="${bgStyle}">${a.avatar?'':`<span>${esc(a.name.slice(0,2).toUpperCase())}</span>`}</span>
        </span>
        <b class="home-artist-name"><span>${esc(a.name)}</span>${verifiedBadge}</b>
        <small class="home-artist-role">${esc(roleSub)}</small>
      </button>
      <button type="button" class="home-artist-play-btn" data-home-artist-play="${esc(a.name)}" data-home-artist-gid="${esc(a.id||'')}" aria-label="Слушать ${esc(a.name)}">${playIconSvg}</button>
    </article>`;
  }).join('');
}
function bindArtistCardsEvents(container,artists){
  container.querySelectorAll('[data-home-artist-open]').forEach(btn=>{
    btn.onclick=()=>openArtist(btn.dataset.homeArtistOpen,{globalArtistId:btn.dataset.homeArtistGid||''});
  });
  container.querySelectorAll('[data-home-artist-play]').forEach(btn=>{
    btn.onclick=async event=>{
      event.stopPropagation();
      const nm=btn.dataset.homeArtistPlay;
      const gid=btn.dataset.homeArtistGid||'';
      if(gid){
        await playGlobalOrLocalArtist(nm,gid);
        return;
      }
      const target=artists.find(a=>a.name===nm);
      if(target?.tracks?.length){
        toggleContextPlayback(target.tracks,{artist:target.name,contextKey:`artist:${target.name.toLowerCase()}`,sourceLabel:`${target.name} · Популярное`});
      }else{
        await playGlobalOrLocalArtist(nm,'');
      }
    };
  });
}
function getPersonalizedHomeArtists(){
  const feed=getHydratedHomeFeed();
  if(feed?.artists?.length){
    return feed.artists.map(a=>({
      id:String(a.id||''),
      name:String(a.name||''),
      avatar:a.avatar||'',
      verified:a.verified!==false,
      monthlyListeners:Number(a.monthlyListeners||a.fans)||0,
      isGlobal:true,
      tracks:[]
    })).filter(a=>a.name);
  }
  return getAllHomeArtists();
}
function renderHomeArtists(){
  const rail=$('#homeArtistsRail');
  const section=$('#homeArtistsSection');
  if(!rail)return;
  const feed=getHydratedHomeFeed();
  const artists=getPersonalizedHomeArtists();
  const titleEl=$('#homeArtistsTitle');
  const eyebrowEl=$('#homeArtistsEyebrow');
  if(titleEl)titleEl.textContent=feed?.personalized?'Твои любимые исполнители':'Популярные исполнители';
  if(eyebrowEl)eyebrowEl.textContent=feed?.personalized?'ПОДСТРАИВАЕТСЯ ПОД ТВОЙ ВКУС И ПОИСК':'ПОПУЛЯРНЫЕ АРТИСТЫ STEVSMEDIA';
  if(section)section.hidden=!artists.length;
  rail.innerHTML=renderArtistCardsMarkup(artists.slice(0,16));
  bindArtistCardsEvents(rail,artists);
  syncAllContextPlayButtons();
}

function renderHomeBecauseYouListened(){
  const sec=$('#homeBecauseSection');
  const rail=$('#homeBecauseRail');
  if(!sec||!rail)return;
  const feed=getHydratedHomeFeed();
  const block=feed?.becauseYouListened;
  if(!block||!block.tracks?.length||!isUserAuthedForViews()){
    sec.hidden=true;
    return;
  }
  sec.hidden=false;
  const av=$('#homeBecauseAvatar');
  if(av){
    if(block.anchorAvatar){
      av.style.backgroundImage=`url('${block.anchorAvatar}')`;
      av.textContent='';
      av.hidden=false;
    }else{
      av.hidden=true;
    }
    av.onclick=()=>openArtist(block.anchorArtist,{globalArtistId:block.anchorId});
  }
  const ey=$('#homeBecauseEyebrow');
  const ti=$('#homeBecauseTitle');
  if(ey)ey.textContent=block.eyebrow||'ПО МОТИВАМ ТВОИХ НЕДАВНИХ ДЕЙСТВИЙ';
  if(ti)ti.textContent=block.title||`Похоже на ${block.anchorArtist}`;
  const tracks=block.tracks.slice(0,14);
  rail.innerHTML=tracks.map(track=>{
    const palette=art[(track.art??0)%art.length]||art[0];
    const coverStyle=track.cover?`background-image:url('${esc(track.cover)}')`:`background:radial-gradient(ellipse at 68% 25%,${palette[1]},transparent 42%),linear-gradient(145deg,${palette[0]},#101114)`;
    return `<article class="home-media-card"><button class="home-media-main" data-because-play="${esc(track.id)}" aria-label="Включить ${esc(track.title)}"><span class="home-media-cover" style="${coverStyle}">${track.cover?'':`<span class="cover-glyph">${palette[2]}</span>`}</span><b>${esc(track.title)}</b></button><button type="button" class="home-media-play-btn" data-because-play="${esc(track.id)}" aria-label="Включить ${esc(track.title)}">${playIconSvg}</button><small class="home-media-artist">${artistCardLinksHtml(track.artist||'StevsMedia')}</small></article>`;
  }).join('');
  rail.querySelectorAll('[data-because-play]').forEach(btn=>btn.onclick=ev=>{
    ev.stopPropagation();
    const tid=btn.dataset.becausePlay;
    if(tid)playOrToggle(tid,tracks);
  });
  syncAllContextPlayButtons();
}

function renderHomeListenToday(){
  const sec=$('#homeListenTodaySection');
  const rail=$('#homeListenTodayRail');
  if(!sec||!rail)return;
  const feed=getHydratedHomeFeed();
  const tracks=(feed?.listenToday||[]).slice(0,14);
  if(!tracks.length){sec.hidden=true;return;}
  sec.hidden=false;
  rail.innerHTML=tracks.map(track=>{
    const palette=art[(track.art??0)%art.length]||art[0];
    const coverStyle=track.cover?`background-image:url('${esc(track.cover)}')`:`background:radial-gradient(ellipse at 68% 25%,${palette[1]},transparent 42%),linear-gradient(145deg,${palette[0]},#101114)`;
    return `<article class="home-media-card"><button class="home-media-main" data-today-play="${esc(track.id)}" aria-label="Включить ${esc(track.title)}"><span class="home-media-cover" style="${coverStyle}">${track.cover?'':`<span class="cover-glyph">${palette[2]}</span>`}</span><b>${esc(track.title)}</b></button><button type="button" class="home-media-play-btn" data-today-play="${esc(track.id)}" aria-label="Включить ${esc(track.title)}">${playIconSvg}</button><small class="home-media-artist">${artistCardLinksHtml(track.artist||'StevsMedia')}</small></article>`;
  }).join('');
  rail.querySelectorAll('[data-today-play]').forEach(btn=>btn.onclick=ev=>{
    ev.stopPropagation();
    const tid=btn.dataset.todayPlay;
    if(tid)playOrToggle(tid,tracks);
  });
  syncAllContextPlayButtons();
}

const HOME_VIBE_STATIONS=[
  {
    id:'stream',
    title:'Для стрима',
    subtitle:'Фоновый бит и драйв для эфиров',
    cover:'./assets/station-stream.jpg?v=186',
    glow:'rgba(168,85,247,0.44)',
    artists:['QMIIR','BONES','eliozie'],
    keywords:['hdmi','ctrlaltdelete','sodium','gta','phonk','cyber','night','drift','beat']
  },
  {
    id:'running',
    title:'Для бега',
    subtitle:'Темп и энергия для пробежек',
    cover:'./assets/station-running.jpg?v=186',
    glow:'rgba(56,189,248,0.42)',
    artists:['QMIIR','Xavier Wulf','Chris Travis'],
    keywords:['speed','turbo','run','fast','drift','montagem','brasil','sped','energy','road']
  },
  {
    id:'vibe',
    title:'Для вайба',
    subtitle:'Ночной звук и атмосферный бит',
    cover:'./assets/station-vibe.jpg?v=186',
    glow:'rgba(192,132,252,0.42)',
    artists:['BONES','Chris Travis','Brevin Kim'],
    keywords:['night','rain','vibe','dream','cloud','slowed','smoke','city','neon']
  },
  {
    id:'workout',
    title:'Для тренировок',
    subtitle:'Мощный бас и максимум фокуса',
    cover:'./assets/station-workout.jpg?v=186',
    glow:'rgba(225,29,72,0.46)',
    artists:['QMIIR','Xavier Wulf','BONES'],
    keywords:['phonk','hard','dark','trap','bass','rage','montagem','carcass','cadaver','heavy']
  },
  {
    id:'chill',
    title:'Для отдыха',
    subtitle:'Спокойная атмосфера и перезагрузка',
    cover:'./assets/station-chill.jpg?v=186',
    glow:'rgba(148,163,184,0.38)',
    artists:['BONES','Brevin Kim','eliozie'],
    keywords:['chill','burden','withered','acoustic','inlovingmemory','remnants','forest','calm','soft']
  },
  {
    id:'night-drive',
    title:'Night Drive',
    subtitle:'Атмосферные треки для ночных поездок',
    cover:'./assets/stations/night-drive.jpg',
    glow:'rgba(168,85,247,0.45)',
    artists:['QMIIR','Chris Travis','BONES'],
    keywords:['drive','night','drift','midnight','speed','turbo','road']
  },
  {
    id:'drift-phonk',
    title:'Drift Phonk',
    subtitle:'Жёсткий фонк и дрифт-атмосфера',
    cover:'./assets/stations/drift-phonk.jpg',
    glow:'rgba(225,29,72,0.42)',
    artists:['QMIIR'],
    keywords:['phonk','montagem','drift','gta','brasil','favela']
  },
  {
    id:'underground',
    title:'Underground',
    subtitle:'Редкий звук с андеграунд сцены',
    cover:'./assets/stations/underground.jpg',
    glow:'rgba(148,163,184,0.36)',
    artists:['eliozie','Brevin Kim','BONES'],
    keywords:['sesh','broken','dead','error','crt','basement']
  }
];

const savedStationsKey='stevsmedia-saved-stations-v1';
function getSavedStationIds(){try{const v=JSON.parse(localStorage.getItem(savedStationsKey)||'[]');return Array.isArray(v)?v:[];}catch{return [];}}
function isStationSaved(id){return getSavedStationIds().includes(id);}
function toggleStationSaved(stationPlaylist){
  const list=getSavedStationIds(),exists=list.includes(stationPlaylist.id);
  const next=exists?list.filter(x=>x!==stationPlaylist.id):[stationPlaylist.id,...list];
  try{localStorage.setItem(savedStationsKey,JSON.stringify(next));}catch{}
  scheduleCloudSave();
  renderPlaylistNav();
  if($('#page-playlist')?.classList.contains('active'))renderPlaylistDetail();
  toast(exists?`Станция «${stationPlaylist.name}» удалена из медиатеки`:`Станция «${stationPlaylist.name}» добавлена в медиатеку`);
}

const globalStationTracksKey='stevsmedia-global-station-tracks-v1';
const _globalStationInFlight=new Map();

function loadGlobalStationTrackIds(){
  try{
    const raw=JSON.parse(localStorage.getItem(globalStationTracksKey)||'{}');
    return raw&&typeof raw==='object'?raw:{};
  }catch{return {};}
}
function saveGlobalStationTrackIds(stationId,ids){
  try{
    const map=loadGlobalStationTrackIds();
    map[stationId]={ids:ids.slice(0,50),ts:Date.now()};
    localStorage.setItem(globalStationTracksKey,JSON.stringify(map));
  }catch{}
}

async function ensureVibeStationGlobalTracks(stationId){
  const cleanId=String(stationId||'').replace(/^station:/,'');
  if(!cleanId||_globalStationInFlight.has(cleanId))return _globalStationInFlight.get(cleanId)||null;
  const cached=loadGlobalStationTrackIds()[cleanId];
  const cachedTracks=(cached?.ids||[]).map(trackById).filter(Boolean);
  if(cachedTracks.length>=30&&(Date.now()-(Number(cached?.ts)||0))<24*60*60*1000)return cachedTracks;
  const job=(async()=>{
    const apiBase=await resolveGlobalMusicApiBase();
    if(!apiBase)return cachedTracks;
    try{
      const taste=collectUserTasteProfile();
      const seedArtists=[...taste.artistWeights.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,6);
      const r=await fetch(`${apiBase}/api/music/recommendations`,{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({mode:'station',stationId:cleanId,seedArtists,limit:50})
      });
      if(!r.ok)return cachedTracks;
      const d=await r.json().catch(()=>null);
      if(d?.ok&&Array.isArray(d.tracks)&&d.tracks.length){
        const registered=d.tracks.map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
        persistGlobalRecTracks(registered);
        saveGlobalStationTrackIds(cleanId,registered.map(t=>t.id));
        if($('#page-playlist')?.classList.contains('active')&&openPlaylistId===`station:${cleanId}`)renderPlaylistDetail();
        return registered;
      }
    }catch{}
    return cachedTracks;
  })();
  _globalStationInFlight.set(cleanId,job);
  try{return await job;}finally{_globalStationInFlight.delete(cleanId);}
}

function getVibeStationTracks(station){
  const targetCount=50;
  const cachedMap=loadGlobalStationTrackIds();
  const cachedIds=Array.isArray(cachedMap[station.id]?.ids)?cachedMap[station.id].ids:[];
  const globalSaved=cachedIds.map(trackById).filter(Boolean);
  if(globalSaved.length>=20){
    return globalSaved.slice(0,targetCount);
  }
  const list=[...globalSaved,...allTracks()];
  const ranked=[...list].sort((a,b)=>{
    const scoreTrack=tr=>{
      const hay=`${tr.title||''} ${tr.artist||''} ${tr.album||''} ${tr.style||''} ${tr.year||''}`.toLowerCase();
      let s=weeklySeedHash(`st::${station.id}::${tr.id}`)*12;
      station.artists.forEach((ar,idx)=>{if(String(tr.artist||'').toLowerCase().includes(ar.toLowerCase()))s+=36-idx*7;});
      station.keywords.forEach(kw=>{if(hay.includes(kw))s+=18;});
      return s;
    };
    return (scoreTrack(b)-scoreTrack(a))||((b.plays||0)-(a.plays||0));
  });
  const seenBase=new Set();
  const deduped=[];
  const normBase=t=>String(t.title||'').replace(/\s*[\(\[](?:slowed|sped\s*up|super\s*slowed|ultra\s*slowed|reverb|instrumental|remix|nightcore|8d)[^\)\]]*[\)\]]/gi,'').trim().toLowerCase()+'::'+String(t.artist||'').split(/,\s*/)[0].trim().toLowerCase();
  for(const tr of ranked){
    if(tr.isAutoVersion||tr.versionOf)continue;
    const key=normBase(tr);
    if(seenBase.has(key))continue;
    seenBase.add(key);
    deduped.push(tr);
    if(deduped.length>=targetCount)break;
  }
  if(deduped.length<targetCount){
    const pickedIds=new Set(deduped.map(t=>t.id));
    for(const tr of ranked){
      if(pickedIds.has(tr.id))continue;
      pickedIds.add(tr.id);
      deduped.push(tr);
      if(deduped.length>=targetCount)break;
    }
  }
  return deduped.slice(0,targetCount);
}

function buildVibeStationPlaylist(rawId){
  const cleanId=String(rawId||'').replace(/^station:/,'');
  const st=HOME_VIBE_STATIONS.find(x=>x.id===cleanId);
  if(!st)return null;
  const tracks=getVibeStationTracks(st);
  return {
    id:`station:${st.id}`,
    stationId:st.id,
    name:st.title,
    subtitle:`${trackCountLabel(tracks.length)} · ${st.subtitle}`,
    description:st.subtitle,
    durationLabel:formatTotalDuration(tracks),
    cover:st.cover,
    banner:st.cover,
    glow:st.glow,
    art:2,
    trackIds:tracks.map(t=>t.id),
    station:true,
    synthetic:true
  };
}

function renderStationCardsMarkup(stations){
  return stations.map(st=>`
    <article class="vibe-station-card" style="--station-glow:${st.glow}" data-station-id="${esc(st.id)}">
      <button type="button" class="vibe-station-hit" data-open-station="${esc(st.id)}" aria-label="Открыть плейлист станции ${esc(st.title)}">
        <img class="vibe-station-bg" src="${esc(st.cover)}" alt="" loading="lazy" decoding="async">
        <span class="vibe-station-scrim" aria-hidden="true"></span>
        <span class="vibe-station-brand" aria-hidden="true">SM</span>
        <span class="vibe-station-bottom">
          <span class="vibe-station-copy">
            <b>${esc(st.title)}</b>
            <small>${esc(st.subtitle)}</small>
          </span>
        </span>
      </button>
      <button type="button" class="vibe-station-play-btn" data-play-station="${esc(st.id)}" aria-label="Слушать станцию ${esc(st.title)}" title="Слушать ${esc(st.title)}">${playIconSvg}</button>
    </article>
  `).join('');
}

function bindStationCardsEvents(container){
  container.querySelectorAll('[data-open-station]').forEach(btn=>{
    btn.onclick=()=>{
      const st=HOME_VIBE_STATIONS.find(x=>x.id===btn.dataset.openStation);
      if(!st)return;
      openPlaylistId=`station:${st.id}`;
      setPage('playlist');
      void ensureVibeStationGlobalTracks(st.id);
    };
  });
  container.querySelectorAll('[data-play-station]').forEach(btn=>{
    btn.onclick=async event=>{
      event.stopPropagation();
      const st=HOME_VIBE_STATIONS.find(x=>x.id===btn.dataset.playStation);
      if(!st)return;
      let tracks=getVibeStationTracks(st);
      if(tracks.length<10){
        const fetched=await ensureVibeStationGlobalTracks(st.id);
        if(fetched?.length)tracks=fetched;
      }else{
        void ensureVibeStationGlobalTracks(st.id);
      }
      if(!tracks.length)return;
      toggleContextPlayback(tracks,{playlistId:`station:${st.id}`,contextKey:`playlist:station:${st.id}`,sourceLabel:`Станция · ${st.title}`});
    };
  });
}

function renderHomeStations(){
  const rail=$('#homeStationsRail');
  const sec=$('#homeStationsSection');
  const toggleBtn=$('#showAllStationsBtn');
  if(!rail)return;
  if(sec)sec.hidden=false;
  rail.classList.remove('is-expanded');
  if(toggleBtn){
    toggleBtn.innerHTML='Показать все <span>›</span>';
    toggleBtn.onclick=()=>openHomeSection('stations');
  }
  rail.innerHTML=renderStationCardsMarkup(HOME_VIBE_STATIONS.slice(0,5));
  bindStationCardsEvents(rail);
  syncAllContextPlayButtons();
}

function getMadeForYouPlaylists(){
  const weekly=buildWeeklyDiscoveriesPlaylist();
  const radar=buildReleaseRadarPlaylist();
  const cards=[weekly,radar];
  const tgDls=isTelegramAccountLinked()&&isTelegramSaved()?getTelegramDownloads():[];
  if(tgDls.length>0){
    cards.push({...buildTelegramDownloadsPlaylist(),synthetic:true});
  }
  return cards;
}

function renderPlaylistCardsMarkup(cards){
  return cards.map((p,i)=>{
    if(p.favoriteCard){
      return `<article class="quick-card quick-card-favorites" data-card-id="for-you-favorites">
        <button class="quick-card-open" data-open-card="for-you-favorites" aria-label="Открыть Любимые треки">
          <span class="quick-art favorite-quick-art fav-live-art v2-rich-art">
            <span class="tile-brand">SM</span>
          </span>
          <b>${esc(p.name)}</b>
          <small>${esc(p.subtitle)}</small>
        </button>
        <button class="quick-play" data-play-card="for-you-favorites" aria-label="Воспроизвести Любимые треки">${playIconSvg}</button>
      </article>`;
    }
    const thumbCover=p.cover||(p.trackIds||[]).map(trackById).find(t=>t?.cover)?.cover||'';
    const bgStyle=thumbCover?`background-image:url('${esc(thumbCover)}');background-size:cover;background-position:center`:`background:radial-gradient(circle at 68% 25%,${art[(p.art??i)%art.length][1]}99,transparent 42%),linear-gradient(145deg,${art[(p.art??i)%art.length][0]},#101114)`;
    const ribbon=p.mixBadge?`<span class="daily-mix-ribbon" style="--mix-accent:${esc(p.mixAccent||'#22d3ee')}">${esc(p.mixBadge)}</span>`:'';
    return `<article class="quick-card" data-card-id="${esc(p.id)}">
      <button class="quick-card-open" data-open-card="${esc(p.id)}" aria-label="Открыть ${esc(p.name)}">
        <span class="quick-art" style="${bgStyle}">${thumbCover?'':`<span class="cover-glyph">${art[(p.art??i)%art.length][2]}</span>`}<span class="tile-brand">SM</span>${ribbon}</span>
        <b>${esc(p.name)}</b>
        <small>${esc(p.subtitle||'Подборка StevsMedia')}</small>
      </button>
      <button class="quick-play" data-play-card="${esc(p.id)}" aria-label="Воспроизвести ${esc(p.name)}">${playIconSvg}</button>
    </article>`;
  }).join('');
}

function bindPlaylistCardsEvents(container,cards){
  const resolveCard=id=>cards.find(x=>x.id===id)||playlistById(id);
  $$('[data-open-card]',container).forEach(button=>button.onclick=()=>{
    const p=resolveCard(button.dataset.openCard);
    if(p?.favoriteCard){setPage('library');}
    else if(p){openPlaylistId=p.id;setPage('playlist');}
  });
  $$('[data-play-card]',container).forEach(button=>button.onclick=event=>{
    event.stopPropagation();
    const p=resolveCard(button.dataset.playCard);
    if(!p)return;
    const tracks=(p.trackIds||[]).map(trackById).filter(t=>t&&(!p.synthetic||!isTrackHidden(p.id,t.id)));
    if(tracks[0]){
      toggleContextPlayback(tracks,p.favoriteCard
        ? {contextKey:'favorites',sourceLabel:'Любимые треки'}
        : {playlistId:p.id,contextKey:`playlist:${p.id}`,sourceLabel:p.name});
    }else if(p){openPlaylistId=p.id;setPage('playlist');}
  });
}

function renderSectionGridPage(){
  const root=$('#sectionGridRoot');
  if(!root)return;
  const key=openSectionKey||'made-for-you';
  const userName=window.stevsAccountApi?.getProfile?.()?.displayName||cloudUser?.user_metadata?.username||cloudUser?.user_metadata?.display_name||cloudUser?.user_metadata?.name||cloudUser?.email?.split('@')[0]||'';

  if(key==='made-for-you'){
    const cards=getMadeForYouPlaylists();
    const title=isUserAuthedForViews()&&userName&&userName!=='StevsOnE'?`Только для тебя, ${userName}`:'Только для тебя';
    root.innerHTML=`
      <section class="section-grid-page">
        <header class="section-grid-head">
          <h1>${esc(title)}</h1>
          <p class="subtitle">Твои персональные плейлисты</p>
        </header>
        <div class="section-grid-cards" id="sectionCardsGrid">${renderPlaylistCardsMarkup(cards)}</div>
      </section>`;
    bindPlaylistCardsEvents(root,cards);
    syncAllContextPlayButtons();
    return;
  }

  if(key==='stations'){
    root.innerHTML=`
      <section class="section-grid-page">
        <header class="section-grid-head">
          <h1>Рекомендуемые станции</h1>
          <p class="subtitle">Автоматические подборки и радио на основе твоего вкуса</p>
        </header>
        <div class="vibe-stations-grid section-grid-stations" id="sectionStationsGrid">${renderStationCardsMarkup(HOME_VIBE_STATIONS)}</div>
      </section>`;
    bindStationCardsEvents(root);
    syncAllContextPlayButtons();
    return;
  }

  if(key==='artists'){
    const artists=getPersonalizedHomeArtists();
    root.innerHTML=`
      <section class="section-grid-page">
        <header class="section-grid-head">
          <h1>Твои любимые исполнители</h1>
          <p class="subtitle">${artists.length} исполнителей на основе твоего вкуса</p>
        </header>
        <div class="section-grid-artists" id="sectionArtistsGrid">${renderArtistCardsMarkup(artists)}</div>
      </section>`;
    bindArtistCardsEvents(root,artists);
    syncAllContextPlayButtons();
    return;
  }

  if(key==='because'||key==='listen-today'){
    const feed=getHydratedHomeFeed();
    const isBecause=key==='because';
    const list=isBecause?(feed?.becauseYouListened?.tracks||[]):(feed?.listenToday||[]);
    const heading=isBecause?(feed?.becauseYouListened?.title||'Похоже на твой вкус'):'Послушай сегодня';
    root.innerHTML=`
      <section class="section-grid-page">
        <header class="section-grid-head">
          <h1>${esc(heading)}</h1>
          <p class="subtitle">${trackCountLabel(list.length)} · персональная подборка StevsMedia</p>
        </header>
        ${list.length?`
          <div class="section-heading" style="margin-top:8px"><div><h2>Треки подборки</h2></div><button type="button" class="play-cta" id="sectionPlayAllTaste">▶ Слушать все</button></div>
          <div class="artist-track-list spotify-artist-rows" id="sectionTasteTrackRows">${list.map((t,i)=>row(t,i,{favoriteButton:true,plays:t.plays})).join('')}</div>
        `:'<p class="empty-note">Послушай или найди пару треков — и подборка соберётся автоматически.</p>'}
      </section>`;
    $('#sectionPlayAllTaste')?.addEventListener('click',()=>toggleContextPlayback(list,{contextKey:`section:${key}`,sourceLabel:heading}));
    $$('#sectionTasteTrackRows [data-play-track]').forEach(b=>b.onclick=()=>playOrToggle(b.dataset.playTrack,list));
    $$('#sectionTasteTrackRows [data-toggle-favorite]').forEach(b=>b.onclick=()=>{toggleFavoriteTrack(b.dataset.toggleFavorite);renderSectionGridPage();});
    $$('#sectionTasteTrackRows [data-add-track]').forEach(b=>b.onclick=()=>openAddTrackDialog(b.dataset.addTrack));
    syncAllContextPlayButtons();
    return;
  }

  const grouped=getGroupedHomeReleases(allTracks());
  const releaseCardHtml=rel=>{
    const palette=art[(rel.art??0)%art.length]||art[0];
    const coverStyle=rel.cover?`background-image:url('${esc(rel.cover)}')`:`background:radial-gradient(ellipse at 68% 25%,${palette[1]},transparent 42%),linear-gradient(145deg,${palette[0]},#101114)`;
    const typeLabel=rel.recordType==='single'?'Сингл':rel.recordType==='ep'?'EP':rel.recordType==='album'?'Альбом':(rel.tracks?.length>=4?'Альбом':rel.tracks?.length>=2?'EP':'Сингл');
    const metaSub=rel.year?`${rel.year} · ${typeLabel}`:typeLabel;
    if(rel.isGlobalAlbum){
      return `<article class="home-media-card"><button class="home-media-main" data-open-global-album="${esc(rel.id)}" aria-label="Открыть релиз ${esc(rel.title)}"><span class="home-media-cover" style="${coverStyle}">${rel.cover?'':`<span class="cover-glyph">${palette[2]}</span>`}</span><b>${esc(rel.title)}</b></button><button type="button" class="home-media-play-btn" data-play-global-album="${esc(rel.id)}" data-play-global-album-title="${esc(rel.title)}" aria-label="Включить ${esc(rel.title)}">${playIconSvg}</button><small class="home-media-artist">${artistCardLinksHtml(rel.artist)} · ${esc(metaSub)}</small></article>`;
    }
    return `<article class="home-media-card"><button class="home-media-main" data-open-home-release="${esc(rel.seed.id)}" aria-label="Открыть релиз ${esc(rel.title)}"><span class="home-media-cover" style="${coverStyle}">${rel.cover?'':`<span class="cover-glyph">${palette[2]}</span>`}</span><b>${esc(rel.title)}</b></button><button type="button" class="home-media-play-btn" data-home-release-play="${esc(rel.seed.id)}" aria-label="Включить ${esc(rel.title)}">${playIconSvg}</button><small class="home-media-artist">${artistCardLinksHtml(rel.artist)} · ${esc(metaSub)}</small></article>`;
  };

  if(key==='new-releases'||key==='popular-albums'){
    const feed=getHydratedHomeFeed();
    const globalList=(key==='new-releases'?feed?.newReleases:feed?.popularAlbums)||[];
    const list=globalList.length
      ? globalList.map((a,i)=>({...a,isGlobalAlbum:true,art:i%art.length}))
      : (key==='new-releases'
        ? [...grouped].sort((a,b)=>(b.year-a.year)||(a.bestRank-b.bestRank))
        : [...grouped].sort((a,b)=>(b.tracks.length>1?1:0)-(a.tracks.length>1?1:0)||(b.totalPlays-a.totalPlays)||(a.bestRank-b.bestRank)));
    const title=key==='new-releases'?'Новые релизы для тебя':'Популярные альбомы и синглы';
    root.innerHTML=`
      <section class="section-grid-page">
        <header class="section-grid-head">
          <h1>${esc(title)}</h1>
          <p class="subtitle">${list.length} релизов на основе твоего вкуса</p>
        </header>
        <div class="section-grid-cards section-grid-releases">${list.map(releaseCardHtml).join('')}</div>
      </section>`;
    root.querySelectorAll('[data-open-global-album]').forEach(button=>button.onclick=()=>openGlobalAlbum(button.dataset.openGlobalAlbum));
    root.querySelectorAll('[data-play-global-album]').forEach(button=>button.onclick=ev=>{ev.stopPropagation();void playGlobalAlbumById(button.dataset.playGlobalAlbum,button.dataset.playGlobalAlbumTitle);});
    root.querySelectorAll('[data-home-release-play]').forEach(button=>button.onclick=event=>{
      event.stopPropagation();
      const seed=trackById(button.dataset.homeReleasePlay);
      if(!seed)return;
      const relTracks=allReleaseTracks(seed);
      toggleContextPlayback(relTracks.length?relTracks:[seed],{contextKey:getReleaseContextKey(seed),sourceLabel:seed.releaseTitle||seed.album||seed.title});
    });
    root.querySelectorAll('[data-open-home-release]').forEach(button=>button.onclick=()=>{openAlbumTrackId=button.dataset.openHomeRelease;setPage('album');});
    syncAllContextPlayButtons();
    return;
  }

  if(key==='global-charts'){
    const charts=globalChartsCache;
    const gTracks=(charts?.tracks||[]).map(t=>registerGlobalTrack(t,_globalApiBase)).filter(Boolean);
    const gArtists=charts?.artists||[];
    root.innerHTML=`
      <section class="section-grid-page">
        <header class="section-grid-head">
          <h1>Мировые чарты</h1>
          <p class="subtitle">Глобальный каталог StevsMedia · Топ треки и исполнители мира</p>
        </header>
        ${gTracks.length?`
          <div class="section-heading" style="margin-top:8px"><div><h2>Топ треки мира</h2></div><button type="button" class="play-cta" id="globalChartsPlayAll">▶ Слушать чарт</button></div>
          <div class="artist-track-list spotify-artist-rows" id="globalChartsTrackRows">${gTracks.map((t,i)=>row(t,i,{favoriteButton:true,plays:t.plays})).join('')}</div>
        `:'<div class="global-loading-box"><span class="search-pop-spinner"></span><span>Загружаем мировые чарты…</span></div>'}
        ${gArtists.length?`
          <div class="section-heading" style="margin-top:28px"><div><h2>Популярные исполнители мира</h2></div></div>
          <div class="section-grid-artists" id="globalChartsArtistsGrid">${gArtists.map(a=>`
            <article class="home-artist-card">
              <button type="button" class="home-artist-main" data-open-global-artist="${esc(a.name)}" data-global-artist-id="${esc(a.id)}">
                <span class="home-artist-avatar" style="${a.avatar?`background-image:url('${esc(a.avatar)}')`:''}">${a.avatar?'':esc(a.name.slice(0,1).toUpperCase())}</span>
                <b>${esc(a.name)}</b>
              </button>
              <small class="home-artist-role">Исполнитель</small>
            </article>
          `).join('')}</div>
        `:''}
      </section>`;
    if(!gTracks.length){
      void fetchGlobalCharts(30).then(res=>{if(res?.tracks?.length&&openSectionKey==='global-charts'&&$('#page-section')?.classList.contains('active'))renderSectionGridPage();});
      return;
    }
    $('#globalChartsPlayAll')?.addEventListener('click',()=>toggleContextPlayback(gTracks,{contextKey:'global-charts',sourceLabel:'Мировые чарты'}));
    $$('#globalChartsTrackRows [data-play-track]').forEach(b=>b.onclick=()=>playOrToggle(b.dataset.playTrack,gTracks));
    $$('#globalChartsTrackRows [data-toggle-favorite]').forEach(b=>b.onclick=()=>{toggleFavoriteTrack(b.dataset.toggleFavorite);renderSectionGridPage();});
    $$('#globalChartsTrackRows [data-add-track]').forEach(b=>b.onclick=()=>openAddTrackDialog(b.dataset.addTrack));
    root.querySelectorAll('[data-open-global-artist]').forEach(b=>b.onclick=()=>openArtist(b.dataset.openGlobalArtist,{globalArtistId:b.dataset.globalArtistId}));
    syncAllContextPlayButtons();
    return;
  }

  if(key==='free-music'){
    const freeTracks=(globalFreeMusicCache?.tracks||[]).map(t=>registerGlobalTrack(t,_globalApiBase)).filter(Boolean);
    root.innerHTML=`
      <section class="section-grid-page">
        <header class="section-grid-head">
          <h1>Свободная музыка · Без АП</h1>
          <p class="subtitle">Открытый каталог и треки по лицензии CC — можно слушать и использовать свободно</p>
        </header>
        ${freeTracks.length?`
          <div class="section-heading" style="margin-top:8px"><div><h2>В тренде без АП</h2></div><button type="button" class="play-cta" id="freeMusicPlayAll">▶ Слушать все</button></div>
          <div class="artist-track-list spotify-artist-rows" id="freeMusicTrackRows">${freeTracks.map((t,i)=>row(t,i,{favoriteButton:true,plays:t.plays})).join('')}</div>
        `:'<div class="global-loading-box"><span class="search-pop-spinner"></span><span>Загружаем свободную музыку…</span></div>'}
      </section>`;
    if(!freeTracks.length){
      void fetchFreeMusic(28).then(res=>{if(res?.tracks?.length&&openSectionKey==='free-music'&&$('#page-section')?.classList.contains('active'))renderSectionGridPage();});
      return;
    }
    $('#freeMusicPlayAll')?.addEventListener('click',()=>toggleContextPlayback(freeTracks,{contextKey:'free-music',sourceLabel:'Свободная музыка · Без АП'}));
    $$('#freeMusicTrackRows [data-play-track]').forEach(b=>b.onclick=()=>playOrToggle(b.dataset.playTrack,freeTracks));
    $$('#freeMusicTrackRows [data-toggle-favorite]').forEach(b=>b.onclick=()=>{toggleFavoriteTrack(b.dataset.toggleFavorite);renderSectionGridPage();});
    $$('#freeMusicTrackRows [data-add-track]').forEach(b=>b.onclick=()=>openAddTrackDialog(b.dataset.addTrack));
    syncAllContextPlayButtons();
    return;
  }

  if(key==='recent'){
    const recentIds=(()=>{try{return JSON.parse(localStorage.getItem('stevsmedia-recently-played-v1')||'[]');}catch{return [];}})();
    const recent=recentIds.map(trackById).filter(Boolean);
    root.innerHTML=`
      <section class="section-grid-page">
        <header class="section-grid-head">
          <h1>Недавно прослушано</h1>
          <p class="subtitle">${trackCountLabel(recent.length)}</p>
        </header>
        <div class="section-grid-cards section-grid-releases">${recent.map(track=>{
          const palette=art[(track.art??0)%art.length]||art[0];
          const coverStyle=track.cover?`background-image:url('${esc(track.cover)}')`:`background:radial-gradient(ellipse at 68% 25%,${palette[1]},transparent 42%),linear-gradient(145deg,${palette[0]},#101114)`;
          return `<article class="home-media-card"><button class="home-media-main" data-open-home-release="${esc(track.id)}" aria-label="Открыть ${esc(track.title)}"><span class="home-media-cover" style="${coverStyle}">${track.cover?'':`<span class="cover-glyph">${palette[2]}</span>`}</span><b>${esc(track.title)}</b></button><button type="button" class="home-media-play-btn" data-home-track="${esc(track.id)}" aria-label="Включить ${esc(track.title)}">${playIconSvg}</button><small class="home-media-artist">${artistCardLinksHtml(track.artist||'StevsMedia')}</small></article>`;
        }).join('')||'<p class="empty-note">История прослушиваний пока пуста.</p>'}</div>
      </section>`;
    root.querySelectorAll('[data-home-track]').forEach(button=>button.onclick=event=>{
      event.stopPropagation();
      const tr=trackById(button.dataset.homeTrack);
      if(tr)playOrToggle(tr.id,recent);
    });
    root.querySelectorAll('[data-open-home-release]').forEach(button=>button.onclick=()=>{openAlbumTrackId=button.dataset.openHomeRelease;setPage('album');});
    syncAllContextPlayButtons();
  }
}

function renderHomeRails(fromHomeFeed=false){
 const recentIds=(()=>{try{return JSON.parse(localStorage.getItem('stevsmedia-recently-played-v1')||'[]');}catch{return [];}})();
 const recent=recentIds.map(trackById).filter(Boolean);
 const feed=getHydratedHomeFeed();
 const grouped=getGroupedHomeReleases(allTracks());
 const newestReleases=feed?.newReleases?.length
   ? feed.newReleases.slice(0,16).map((a,i)=>({...a,isGlobalAlbum:true,art:i%art.length}))
   : [...grouped].sort((a,b)=>(b.year-a.year)||(a.bestRank-b.bestRank)).slice(0,16);
 const popularReleases=feed?.popularAlbums?.length
   ? feed.popularAlbums.slice(0,16).map((a,i)=>({...a,isGlobalAlbum:true,art:i%art.length}))
   : [...grouped].sort((a,b)=>(b.tracks.length>1?1:0)-(a.tracks.length>1?1:0)||(b.totalPlays-a.totalPlays)||(a.bestRank-b.bestRank)).slice(0,16);

 const releaseCard=rel=>{
  const palette=art[(rel.art??0)%art.length]||art[0];
  const coverStyle=rel.cover?`background-image:url('${esc(rel.cover)}')`:`background:radial-gradient(ellipse at 68% 25%,${palette[1]},transparent 42%),linear-gradient(145deg,${palette[0]},#101114)`;
  const typeLabel=rel.recordType==='single'?'Сингл':rel.recordType==='ep'?'EP':rel.recordType==='album'?'Альбом':(rel.tracks?.length>=4?'Альбом':rel.tracks?.length>=2?'EP':'Сингл');
  const metaSub=rel.year?`${rel.year} · ${typeLabel}`:typeLabel;
  if(rel.isGlobalAlbum){
   return `<article class="home-media-card"><button class="home-media-main" data-open-global-album="${esc(rel.id)}" aria-label="Открыть релиз ${esc(rel.title)}"><span class="home-media-cover" style="${coverStyle}">${rel.cover?'':`<span class="cover-glyph">${palette[2]}</span>`}</span><b>${esc(rel.title)}</b></button><button type="button" class="home-media-play-btn" data-play-global-album="${esc(rel.id)}" data-play-global-album-title="${esc(rel.title)}" aria-label="Включить ${esc(rel.title)}">${playIconSvg}</button><small class="home-media-artist">${artistCardLinksHtml(rel.artist)} · ${esc(metaSub)}</small></article>`;
  }
  return `<article class="home-media-card"><button class="home-media-main" data-open-home-release="${esc(rel.seed.id)}" aria-label="Открыть релиз ${esc(rel.title)}"><span class="home-media-cover" style="${coverStyle}">${rel.cover?'':`<span class="cover-glyph">${palette[2]}</span>`}</span><b>${esc(rel.title)}</b></button><button type="button" class="home-media-play-btn" data-home-release-play="${esc(rel.seed.id)}" aria-label="Включить ${esc(rel.title)}">${playIconSvg}</button><small class="home-media-artist">${artistCardLinksHtml(rel.artist)} · ${esc(metaSub)}</small></article>`;
 };

 const trackCard=track=>{
  const palette=art[(track.art??0)%art.length]||art[0];
  const coverStyle=track.cover?`background-image:url('${esc(track.cover)}')`:`background:radial-gradient(ellipse at 68% 25%,${palette[1]},transparent 42%),linear-gradient(145deg,${palette[0]},#101114)`;
  return `<article class="home-media-card"><button class="home-media-main" data-open-home-release="${esc(track.id)}" aria-label="Открыть ${esc(track.title)}"><span class="home-media-cover" style="${coverStyle}">${track.cover?'':`<span class="cover-glyph">${palette[2]}</span>`}</span><b>${esc(track.title)}</b></button><button type="button" class="home-media-play-btn" data-home-track="${esc(track.id)}" aria-label="Включить ${esc(track.title)}">${playIconSvg}</button><small class="home-media-artist">${artistCardLinksHtml(track.artist||'StevsMedia')}</small></article>`;
 };

 const bindReleaseRail=(railId,list)=>{
  const rail=$(`#${railId}`);if(!rail)return;
  rail.innerHTML=list.map(releaseCard).join('');
  rail.querySelectorAll('[data-open-global-album]').forEach(button=>button.onclick=()=>openGlobalAlbum(button.dataset.openGlobalAlbum));
  rail.querySelectorAll('[data-play-global-album]').forEach(button=>button.onclick=event=>{
   event.stopPropagation();
   void playGlobalAlbumById(button.dataset.playGlobalAlbum,button.dataset.playGlobalAlbumTitle);
  });
  rail.querySelectorAll('[data-home-release-play]').forEach(button=>button.onclick=event=>{
   event.stopPropagation();
   const seed=trackById(button.dataset.homeReleasePlay);
   if(!seed)return;
   const relTracks=allReleaseTracks(seed);
   toggleContextPlayback(relTracks.length?relTracks:[seed],{contextKey:getReleaseContextKey(seed),sourceLabel:seed.releaseTitle||seed.album||seed.title});
  });
  rail.querySelectorAll('[data-open-home-release]').forEach(button=>button.onclick=()=>{openAlbumTrackId=button.dataset.openHomeRelease;setPage('album');});
 };

 bindReleaseRail('newReleaseRail',newestReleases);
 bindReleaseRail('popularAlbumsRail',popularReleases);

 const recentSec=$('#homeRecentSection');
 const recentRail=$('#recentRail');
 if(recentRail){
  if(recentSec)recentSec.hidden=!recent.length;
  recentRail.innerHTML=recent.slice(0,14).map(trackCard).join('');
  recentRail.querySelectorAll('[data-home-track]').forEach(button=>button.onclick=event=>{
   event.stopPropagation();
   const track=trackById(button.dataset.homeTrack);
   if(!track)return;
   if(activeTrackId===track.id&&audio.src){
    playOrToggle(track.id,recent);
   }else{
    playTrack(track.id,recent,false,{contextKey:`track:${track.id}`,sourceLabel:'Недавно прослушано'});
   }
  });
  recentRail.querySelectorAll('[data-open-home-release]').forEach(button=>button.onclick=()=>{openAlbumTrackId=button.dataset.openHomeRelease;setPage('album');});
 }

 const name=window.stevsAccountApi?.getProfile?.()?.displayName||cloudUser?.user_metadata?.username||cloudUser?.user_metadata?.display_name||cloudUser?.user_metadata?.name||cloudUser?.email?.split('@')[0];
 if(!isUserAuthedForViews()){$('#personalizedTitle').textContent='Популярные треки';}else{$('#personalizedTitle').textContent=name&&name!=='StevsOnE'?`Только для тебя, ${name}`:'Только для тебя';}
 $('#personalizedSubtitle').textContent='Любимые треки и персональные подборки';
 if(!fromHomeFeed){
  renderHomeDynamicPills();
  renderHomeJumpBackGrid();
  renderQuick();
  renderHomeArtists();
  renderHomeBecauseYouListened();
  renderHomeListenToday();
  renderHomeStations();
  void loadHomeGlobalCharts();
  void loadHomeFreeMusic();
 }
}
function isUserAuthedForViews(){
  if(typeof window.isStevsAuthenticated==='function'&&window.isStevsAuthenticated())return true;
  if(cloudUser?.id)return true;
  try{
    if(localStorage.getItem('stevsmedia-eco-connected-v1')==='true'){
      const linked=JSON.parse(localStorage.getItem('stevsmedia-linked-tg-v1')||'null');
      if(linked?.id)return true;
    }
    const raw=JSON.parse(localStorage.getItem('stevsmedia-auth-session')||'null');
    if(raw?.access_token&&raw?.user?.id)return true;
  }catch{}
  return false;
}
function renderQuick(){
 const grid=$('#quickGrid');if(!grid)return;
 const authed=isUserAuthedForViews();
 const titleEl=$('#personalizedTitle');
 if(!authed){
  if(titleEl)titleEl.textContent='Популярные треки';
  const topTracks=[...importedTracks]
    .sort((a,b)=>(Number(b.plays)||0)-(Number(a.plays)||0))
    .slice(0,12);
  grid.innerHTML=topTracks.map((t,i)=>{
   const bgStyle=t.cover?`background-image:url('${esc(t.cover)}');background-size:cover;background-position:center`:`background:radial-gradient(circle at 68% 25%,${art[i%art.length][1]}99,transparent 42%),linear-gradient(145deg,${art[i%art.length][0]},#101114)`;
   return `<article class="quick-card guest-trending-card" data-card-id="${esc(t.id)}">
    <button class="quick-card-open" data-open-guest-track="${esc(t.id)}" aria-label="Открыть ${esc(t.title)}">
     <span class="quick-art" style="${bgStyle}">${t.cover?'':`<span class="cover-glyph">${art[i%art.length][2]}</span>`}</span>
     <b>${esc(t.title)}</b>
     <small>${esc(t.artist||'StevsMedia')}</small>
    </button>
    <button class="quick-play" data-play-guest-track="${esc(t.id)}" aria-label="Воспроизвести ${esc(t.title)}">${playIconSvg}</button>
   </article>`;
  }).join('');
  $$('[data-open-guest-track]',grid).forEach(b=>b.onclick=()=>{openAlbumTrackId=b.dataset.openGuestTrack;setPage('album');});
  $$('[data-play-guest-track]',grid).forEach(b=>b.onclick=ev=>{ev.stopPropagation();const tr=trackById(b.dataset.playGuestTrack);if(tr)playTrack(tr.id,topTracks);});
  syncAllContextPlayButtons();
  return;
 }
 if(titleEl){
  const nm=window.stevsAccountApi?.getProfile?.()?.displayName||cloudUser?.user_metadata?.username||cloudUser?.user_metadata?.display_name||cloudUser?.user_metadata?.name||'';
  titleEl.textContent=nm&&nm!=='StevsOnE'?`Только для тебя, ${nm}`:'Только для тебя';
 }
 const cards=getMadeForYouPlaylists();
 grid.innerHTML=renderPlaylistCardsMarkup(cards);
 bindPlaylistCardsEvents(grid,cards);
 syncAllContextPlayButtons();
}
function applyHomeFilter(filter){homeFilter=filter;$$('[data-home-filter]').forEach(b=>b.classList.toggle('selected',b.dataset.homeFilter===filter));const quick=$('.quick-access-section'),recommend=$('.first-rail'),release=$('#discoveryAlbums')?.closest('.content-section');if(quick)quick.hidden=filter==='music'||filter==='followed';if(recommend)recommend.hidden=filter==='followed';if(release)release.hidden=filter==='followed';if(filter==='followed'){const followed=new Set(JSON.parse(localStorage.getItem('stevsmedia-followed-artists-v1')||'[]'));const tracks=[...new Map(allTracks().filter(t=>String(t.artist||'').split(/,\s*/).some(name=>followed.has(name))).map(t=>[t.album||t.title,t])).values()];let section=$('#followedReleases');if(!section){section=document.createElement('section');section.id='followedReleases';section.className='followed-releases';$('.home-filter-pills').after(section);}section.innerHTML=`<div class="section-heading"><div><p class="eyebrow">ТВОЯ МЕДИАТЕКА</p><h2>Релизы исполнителей, на которых ты подписан</h2></div></div>${tracks.length?`<div class="followed-release-grid">${tracks.map(t=>`<article class="followed-release"><button data-open-album="${t.id}"><span class="followed-cover" style="background-image:url('${esc(t.cover||'')}');background-color:${art[(t.art||0)%art.length][0]}">${t.cover?'':art[(t.art||0)%art.length][2]}</span><b>${esc(t.album||t.title)}</b></button><small class="followed-release-artist">${artistCardLinksHtml(t.artist||'StevsMedia')}</small><button class="discovery-play-button" data-play-album="${t.id}" aria-label="Слушать ${esc(t.title)}">▶</button></article>`).join('')}</div>`:'<p class="empty-note">Здесь появятся релизы после подписки на исполнителей. Открой альбом и нажми «Подписаться».</p>'}`;}else $('#followedReleases')?.remove();$$('#followedReleases [data-open-album]').forEach(b=>b.onclick=()=>{openAlbumTrackId=b.dataset.openAlbum;setPage('album');});$$('#followedReleases [data-play-album]').forEach(b=>b.onclick=()=>{const t=trackById(b.dataset.playAlbum);if(t)playTrack(t.id,allTracks().filter(x=>(x.album||x.title)===(t.album||t.title)));});}
const telegramDownloadsKey='stevsmedia-telegram-downloads-v1';
const telegramDownloadsId='telegram-downloads';
const telegramSavedKey='stevsmedia-telegram-saved-v1';
const telegramPlaylistCover='./assets/telegram-playlist-cover.jpg?v=185';
let tgPlaylistFilter='all';
function clearLocalTelegramSyncState(){
  try{
    localStorage.removeItem('stevsmedia-eco-connected-v1');
    localStorage.removeItem('stevsmedia-eco-device-token-v1');
    localStorage.removeItem('stevsmedia-linked-tg-v1');
    localStorage.removeItem('stevsmedia-linked-tg-owner-v1');
    localStorage.removeItem(telegramDownloadsKey);
    localStorage.removeItem(telegramSavedKey);
  }catch{}
  if(Array.isArray(state.playlists)&&state.playlists.some(p=>p?.isBot)){
    state.playlists=state.playlists.filter(p=>!p?.isBot);
    save();
  }
}
window.stevsDisconnectTelegramLocal=()=>{
  clearLocalTelegramSyncState();
  refreshAllSyncedViews();
  scheduleCloudSave();
};
function isTelegramAccountLinked(){
  const uid=cloudUser?.id||'';
  try{
    const linked=JSON.parse(localStorage.getItem('stevsmedia-linked-tg-v1')||'null');
    if(!linked||!linked.id)return false;
    const ecoOn=localStorage.getItem('stevsmedia-eco-connected-v1')==='true';
    if(!uid&&!ecoOn)return false;
    const owner=localStorage.getItem('stevsmedia-linked-tg-owner-v1')||'';
    if(uid&&owner&&owner!==uid)return false;
    return true;
  }catch{return false;}
}
function isTelegramSaved(){
  if(!isTelegramAccountLinked())return false;
  if(getTelegramDownloads().length===0)return false;
  return localStorage.getItem(telegramSavedKey)!=='false';
}
function toggleTelegramSaved(){
  const next=!isTelegramSaved();
  localStorage.setItem(telegramSavedKey,String(next));
  scheduleCloudSave();
  renderPlaylistNav();
  renderQuickAccess();
  renderQuick();
  if($('#page-playlist')?.classList.contains('active'))renderPlaylistDetail();
  toast(next?'«Плейлист Telegram» добавлен в медиатеку':'«Плейлист Telegram» убран из медиатеки');
}
function getTelegramBotApiUrl(){
  const isLocal=Boolean(window.stevsmediaDesktop)||/^(127\.0\.0\.1|localhost)$/i.test(location.hostname||'');
  if(isLocal)return 'http://127.0.0.1:4380';
  try{
    const saved=localStorage.getItem('stevsmedia-tg-api-url-v1')||'';
    if(saved&&/^https?:\/\//i.test(saved))return saved.replace(/\/+$/,'');
  }catch{}
  return '';
}
function getTelegramDownloads(){
  try{
    const raw=JSON.parse(localStorage.getItem(telegramDownloadsKey)||'[]');
    return Array.isArray(raw)?raw.filter(x=>x&&typeof x==='object'&&(x.id||x.catalogId)):[];
  }catch{return [];}
}
function telegramDownloadToTrack(d){
  if(!d)return null;
  if(d.catalogId){
    const cat=importedTracks.find(t=>t.id===d.catalogId)||releaseVersionTracks.find(t=>t.id===d.catalogId)||globalTrackRegistry.get(d.catalogId);
    if(cat)return cat;
  }
  const apiUrl=(_globalApiBase||getTelegramBotApiUrl()||'').replace(/\/+$/,'');
  let resolvedSrc='';
  if(d.audioId&&apiUrl){
    resolvedSrc=`${apiUrl}/api/audio/${encodeURIComponent(d.audioId)}`;
  }else if(apiUrl&&(d.title||d.artist)){
    const qs=new URLSearchParams();
    if(d.id&&/^(dz:|it:|au:)/i.test(String(d.id)))qs.set('id',String(d.id));
    if(d.title)qs.set('title',String(d.title));
    if(d.artist)qs.set('artist',String(d.artist));
    if(d.duration)qs.set('duration',String(Math.round(Number(d.duration)||0)));
    qs.set('fmt',getPreferredStreamFmt());
    resolvedSrc=`${apiUrl}/api/music/stream?${qs.toString()}`;
  }else if(d.streamUrl){
    resolvedSrc=d.streamUrl;
  }
  return {
    id:d.id,
    title:d.title||'Трек из Telegram',
    artist:d.artist||'Telegram',
    album:d.album||'Плейлист Telegram',
    releaseTitle:d.album||'Плейлист Telegram',
    releaseKey:`tg-dl:${d.id}`,
    duration:Number(d.duration)||0,
    cover:d.thumbUrl||d.cover||'',
    src:resolvedSrc,
    telegramAudioId:d.audioId||'',
    isGlobal:Boolean(!d.audioId),
    skipAutoVersions:true,
    playbackRate:1,
    nativeRate:1,
    style:'Telegram Downloads',
    rightsType:'unknown',
    telegramSource:d.source||'telegram',
    telegramUrl:d.url||'',
    art:0
  };
}
function getTelegramDownloadTracks(){
  return getTelegramDownloads().map(telegramDownloadToTrack).filter(Boolean);
}
function buildTelegramDownloadsPlaylist(){
  const items=getTelegramDownloads();
  const tracks=items.map(telegramDownloadToTrack).filter(Boolean);
  const trackAddedAt={};
  items.forEach(d=>{
    const tid=d.catalogId||d.id;
    if(tid&&d.ts)trackAddedAt[tid]=new Date(d.ts).toISOString();
  });
  return {
    id:telegramDownloadsId,
    name:'Плейлист Telegram',
    subtitle:`Автоплейлист · ${trackCountLabel(tracks.length)}`,
    description:'Все треки, скачанные через Telegram-бота @StevsMedia_bot и Mini App, автоматически собираются здесь.',
    durationLabel:formatTotalDuration(tracks),
    cover:telegramPlaylistCover,
    banner:telegramPlaylistCover,
    art:0,
    trackIds:tracks.map(t=>t.id),
    trackAddedAt,
    synthetic:true,
    systemTelegram:true,
    curated:false
  };
}
function mergeTelegramDownloads(items=[],linkedUser=null){
  const cur=getTelegramDownloads();
  const map=new Map();
  [...(Array.isArray(items)?items:[]),...cur].forEach(d=>{
    if(!d||typeof d!=='object')return;
    const key=d.catalogId||d.id;
    if(!key)return;
    const norm={...d,thumbUrl:d.thumbUrl||d.cover||'',cover:d.cover||d.thumbUrl||''};
    if(!map.has(key))map.set(key,norm);
    else{
      const prev=map.get(key);
      map.set(key,{...prev,...norm,thumbUrl:norm.thumbUrl||prev.thumbUrl||'',cover:norm.cover||prev.cover||'',audioId:d.audioId||prev.audioId||'',streamUrl:d.streamUrl||prev.streamUrl||''});
    }
  });
  const merged=[...map.values()].sort((a,b)=>(Number(b.ts)||0)-(Number(a.ts)||0)).slice(0,200);
  try{localStorage.setItem(telegramDownloadsKey,JSON.stringify(merged));}catch{}
  const ecoActive=localStorage.getItem('stevsmedia-eco-connected-v1')==='true';
  if(linkedUser&&linkedUser.id&&(cloudUser?.id||ecoActive)){
    try{
      localStorage.setItem('stevsmedia-linked-tg-v1',JSON.stringify(linkedUser));
      if(cloudUser?.id)localStorage.setItem('stevsmedia-linked-tg-owner-v1',cloudUser.id);
    }catch{}
  }
  if(merged.length>0&&(cloudUser?.id||ecoActive||linkedUser?.id)){
    if(localStorage.getItem(telegramSavedKey)!=='false'){
      try{localStorage.setItem(telegramSavedKey,'true');}catch{}
    }
  }else if(merged.length===0){
    try{localStorage.removeItem(telegramSavedKey);}catch{}
  }
  refreshAllSyncedViews();
  scheduleCloudSave();
  return merged;
}
function mergeBotPlaylistsIntoState(botPlaylists=[]){
  if(!Array.isArray(botPlaylists)||!botPlaylists.length)return;
  const tomb=getSyncTombstones()?.playlists||{};
  let changed=false;
  const next=[...state.playlists];
  botPlaylists.forEach(bp=>{
    if(!bp||typeof bp!=='object'||!bp.id||tomb[bp.id])return;
    const rawTracks=Array.isArray(bp.tracks)?bp.tracks:[];
    const normTracks=rawTracks.map((tr,i)=>({
      ...tr,
      id:tr.id||tr.catalogId||tr.audioId||`bpl-${bp.id}-${i}`,
      thumbUrl:tr.thumbUrl||tr.cover||tr.thumb||'',
      cover:tr.cover||tr.thumbUrl||tr.thumb||''
    }));
    const normIds=normTracks.map(t=>t.catalogId||t.id).filter(Boolean);
    const normName=String(bp.name||'').trim().toLowerCase();
    const existingIdx=next.findIndex(p=>p.id===bp.id||(normName&&String(p.name||'').trim().toLowerCase()===normName&&p.isBot));
    const entry={
      id:bp.id,
      kind:'playlist',
      name:bp.name||'Плейлист',
      isBot:true,
      tracks:normTracks,
      trackIds:[...new Set(normIds)],
      trackAddedAt:bp.trackAddedAt||{},
      updatedAt:bp.updatedAt||Date.now()
    };
    if(existingIdx>=0){
      next[existingIdx]={...next[existingIdx],...entry,trackIds:[...new Set([...(next[existingIdx].trackIds||[]),...entry.trackIds])]};
    }else{
      next.push(entry);
    }
    changed=true;
  });
  if(changed){
    state.playlists=next;
    save();
    refreshAllSyncedViews();
  }
}
window.stevsMergeBotPlaylists=mergeBotPlaylistsIntoState;

async function pullLinkedTelegramDownloads(){
  let linked=null;
  try{linked=JSON.parse(localStorage.getItem('stevsmedia-linked-tg-v1')||'null');}catch{}
  if(!cloudUser?.id&&!linked?.id)return -1;
  const apiUrl=getTelegramBotApiUrl();
  if(!apiUrl)return -1;
  try{
    const qs=new URLSearchParams();
    if(cloudUser?.id)qs.set('userId',cloudUser.id);
    if(linked?.id)qs.set('tgId',linked.id);
    if(!qs.toString())return -1;
    let bearer='';
    try { bearer=window.stevsCloudAuth?.getSession?.()?.access_token || localStorage.getItem('stevsmedia-eco-device-token-v1') || ''; } catch {}
    const res=await fetch(`${apiUrl}/api/linked-downloads?${qs.toString()}`,{headers:bearer?{Authorization:`Bearer ${bearer}`}:{}});
    if(!res.ok)return -1;
    const data=await res.json().catch(()=>null);
    if(!data?.ok)return -1;
    if(!data.linked){
      clearLocalTelegramSyncState();
      refreshAllSyncedViews();
      return 0;
    }
    if(data.apiUrl&&/^https?:\/\//i.test(data.apiUrl)){
      try{localStorage.setItem('stevsmedia-tg-api-url-v1',data.apiUrl.replace(/\/+$/,''));}catch{}
    }
    const merged=mergeTelegramDownloads(data.telegramDownloads||[],data.telegramUser||null);
    if(Array.isArray(data.playlists)&&data.playlists.length){
      mergeBotPlaylistsIntoState(data.playlists);
    }
    return merged.length;
  }catch{return -1;}
}
window.stevsGetTelegramDownloads=getTelegramDownloads;
window.stevsMergeTelegramDownloads=mergeTelegramDownloads;
window.stevsPullTelegramDownloads=pullLinkedTelegramDownloads;
window.addEventListener('stevsmedia:telegram-library-updated',()=>{void pullLinkedTelegramDownloads();});
function playlistCustomTrackById(id){
  if(!id)return null;
  for(const pl of (state.playlists||[])){
    if(!Array.isArray(pl?.tracks))continue;
    const found=pl.tracks.find(x=>(x.catalogId||x.id)===id);
    if(found)return telegramDownloadToTrack({...found,id:found.catalogId||found.id||id});
  }
  return null;
}
// ─── Global Music Aggregator Engine (100M+ tracks, artists, albums, charts & full-length studio streaming) ───
const globalTracksStorageKey='stevsmedia-global-tracks-v1';
const globalRecTracksStorageKey='stevsmedia-global-recs-tracks-v1';
const globalTrackRegistry=new Map();
const globalArtistCache=new Map();
const globalAlbumCache=new Map();
let globalChartsCache=null;
let globalChartsPromise=null;
let globalFreeMusicCache=null;
let globalFreeMusicPromise=null;
let _globalApiBase='';
let _globalApiBasePromise=null;
let _globalSearchDebounce=null;
let _globalSearchSeq=0;
let _globalSearchLastResult=null;
let _globalSearchTier='all';

let _preferredStreamFmtCache='';
function getPreferredStreamFmt(){
  if(_preferredStreamFmtCache)return _preferredStreamFmtCache;
  if(window.stevsmediaDesktop){
    _preferredStreamFmtCache='webm';
    return 'webm';
  }
  try{
    const probeEl=document.createElement('audio');
    const canOpus=Boolean(probeEl.canPlayType('audio/webm; codecs="opus"'));
    const canAac=Boolean(probeEl.canPlayType('audio/mp4; codecs="mp4a.40.2"'));
    const ua=navigator.userAgent||'';
    const isAppleSafari=/iPhone|iPad|iPod/i.test(ua)||(/Safari/i.test(ua)&&!/Chrome|Chromium|Edg|OPR|Firefox|Android/i.test(ua));
    if(isAppleSafari&&canAac){_preferredStreamFmtCache='mp4';return 'mp4';}
    if(canOpus){_preferredStreamFmtCache='webm';return 'webm';}
    if(canAac){_preferredStreamFmtCache='mp4';return 'mp4';}
  }catch{}
  _preferredStreamFmtCache='mp3';
  return 'mp3';
}

function hashGlobalArt(str=''){
  let h=0;
  for(let i=0;i<str.length;i++)h=((h<<5)-h+str.charCodeAt(i))|0;
  return Math.abs(h);
}

function buildGlobalStreamUrl(raw,apiBase='',fmtOverride=''){
  if(!raw)return '';
  const base=String(apiBase||_globalApiBase||'').replace(/\/+$/,'');
  const fmt=fmtOverride||getPreferredStreamFmt();
  // Route Audius CC tracks through our CORS-clean backend proxy when live so <audio crossorigin="anonymous"> never hits CORS blocks!
  if(String(raw.id||'').startsWith('au:')){
    if(base&&/^https?:\/\//i.test(base)){
      return `${base}/api/music/stream?id=${encodeURIComponent(String(raw.id))}&fmt=mp3`;
    }
    return String(raw.directStreamUrl||`https://api.audius.co/v1/tracks/${encodeURIComponent(String(raw.id).slice(3))}/stream?app_name=StevsMedia`);
  }
  if(raw.directStreamUrl&&/^https?:\/\//i.test(raw.directStreamUrl)&&!base)return String(raw.directStreamUrl);
  if(base&&/^https?:\/\//i.test(base)){
    const qs=new URLSearchParams();
    if(raw.id&&/^(dz:|it:|au:)/i.test(String(raw.id)))qs.set('id',String(raw.id));
    if(raw.title)qs.set('title',String(raw.title));
    if(raw.artist)qs.set('artist',String(raw.artist));
    if(raw.duration)qs.set('duration',String(Math.round(Number(raw.duration)||0)));
    if(raw.previewUrl)qs.set('preview',String(raw.previewUrl));
    qs.set('fmt',fmt);
    return `${base}/api/music/stream?${qs.toString()}`;
  }
  return String(raw.previewUrl||raw.directStreamUrl||raw.src||'');
}

function registerGlobalTrack(raw,apiBase=''){
  if(!raw||!raw.id||!raw.title)return null;
  const base=apiBase||_globalApiBase;
  const existing=globalTrackRegistry.get(raw.id);
  const isCc=raw.rightsTier==='cc'||raw.source==='audius'||String(raw.id).startsWith('au:')||existing?.rightsTier==='cc';
  const merged={
    ...(existing||{}),
    id:String(raw.id),
    globalId:String(raw.globalId||raw.id),
    isGlobal:true,
    source:raw.source||existing?.source||(isCc?'audius':'deezer'),
    title:String(raw.title).trim(),
    artist:String(raw.artist||existing?.artist||'Unknown Artist').trim(),
    artistId:String(raw.artistId||existing?.artistId||''),
    album:String(raw.album||raw.releaseTitle||existing?.album||raw.title).trim(),
    albumId:String(raw.albumId||existing?.albumId||''),
    releaseTitle:String(raw.releaseTitle||raw.album||existing?.releaseTitle||raw.title).trim(),
    releaseKey:String(raw.releaseKey||(raw.albumId?`dz-album:${raw.albumId}`:`dz-track:${raw.globalId||raw.id}`)),
    duration:Math.max(0,Math.round(Number(raw.duration??existing?.duration)||0)),
    explicit:Boolean(raw.explicit??existing?.explicit),
    cover:String(raw.cover||existing?.cover||''),
    previewUrl:String(raw.previewUrl||existing?.previewUrl||''),
    directStreamUrl:String(raw.directStreamUrl||existing?.directStreamUrl||''),
    plays:Number(raw.plays||existing?.plays)||undefined,
    year:Number(raw.year||existing?.year)||undefined,
    rightsTier:isCc?'cc':'licensed',
    licenseLabel:String(raw.licenseLabel||existing?.licenseLabel||(isCc?'Без АП · CC':'Каталог · с АП')),
    skipAutoVersions:true,
    playbackRate:1,
    nativeRate:1,
    style:isCc?'Royalty-Free CC':'Global Catalog',
    rightsType:isCc?'cc':'licensed',
    art:hashGlobalArt(String(raw.id))%art.length,
  };
  merged.src=buildGlobalStreamUrl(merged,base);
  globalTrackRegistry.set(merged.id,merged);
  return merged;
}

function persistGlobalTrack(track){
  if(!track||!track.isGlobal||!track.id)return;
  registerGlobalTrack(track,_globalApiBase);
  try{
    const cur=JSON.parse(localStorage.getItem(globalTracksStorageKey)||'[]');
    const list=Array.isArray(cur)?cur.filter(x=>x&&x.id!==track.id):[];
    const slim={
      id:track.id,globalId:track.globalId,source:track.source,title:track.title,
      artist:track.artist,artistId:track.artistId,album:track.album,albumId:track.albumId,
      releaseTitle:track.releaseTitle,releaseKey:track.releaseKey,duration:track.duration,
      explicit:track.explicit,cover:track.cover,previewUrl:track.previewUrl,
      directStreamUrl:track.directStreamUrl||'',rightsTier:track.rightsTier||'licensed',
      licenseLabel:track.licenseLabel||'',plays:track.plays,year:track.year,isGlobal:true
    };
    list.unshift(slim);
    localStorage.setItem(globalTracksStorageKey,JSON.stringify(list.slice(0,650)));
  }catch{}
}

function persistGlobalRecTracks(tracks=[]){
  if(!Array.isArray(tracks)||!tracks.length)return;
  try{
    const cur=JSON.parse(localStorage.getItem(globalRecTracksStorageKey)||'[]');
    const map=new Map();
    for(const t of tracks){
      if(!t||!t.id)continue;
      map.set(t.id,{
        id:t.id,globalId:t.globalId||t.id,source:t.source||'deezer',title:t.title,
        artist:t.artist,artistId:t.artistId||'',album:t.album||t.title,albumId:t.albumId||'',
        releaseTitle:t.releaseTitle||t.album||t.title,releaseKey:t.releaseKey||`dz-track:${t.id}`,
        duration:t.duration||0,explicit:Boolean(t.explicit),cover:t.cover||'',
        previewUrl:t.previewUrl||'',directStreamUrl:t.directStreamUrl||'',
        rightsTier:t.rightsTier||'licensed',licenseLabel:t.licenseLabel||'',
        plays:t.plays,year:t.year,isGlobal:true
      });
    }
    if(Array.isArray(cur)){
      for(const x of cur){if(x&&x.id&&!map.has(x.id))map.set(x.id,x);}
    }
    localStorage.setItem(globalRecTracksStorageKey,JSON.stringify([...map.values()].slice(0,420)));
  }catch{}
}

function hydrateStoredGlobalTracks(){
  try{
    const arr=JSON.parse(localStorage.getItem(globalTracksStorageKey)||'[]');
    if(Array.isArray(arr))arr.forEach(item=>registerGlobalTrack(item,_globalApiBase));
  }catch{}
  try{
    const recs=JSON.parse(localStorage.getItem(globalRecTracksStorageKey)||'[]');
    if(Array.isArray(recs))recs.forEach(item=>registerGlobalTrack(item,_globalApiBase));
  }catch{}
}
hydrateStoredGlobalTracks();

function refreshRegisteredGlobalTrackUrls(apiBase){
  if(!apiBase)return;
  for(const [id,tr] of globalTrackRegistry.entries()){
    tr.src=buildGlobalStreamUrl(tr,apiBase);
    globalTrackRegistry.set(id,tr);
  }
}

async function resolveGlobalMusicApiBase(forceRefresh=false){
  if(!forceRefresh&&_globalApiBase)return _globalApiBase;
  if(forceRefresh)_globalApiBase='';
  if(_globalApiBasePromise)return _globalApiBasePromise;
  _globalApiBasePromise=(async()=>{
    const probe=async(base,ms=1800)=>{
      const clean=String(base||'').replace(/\/+$/,'');
      if(!clean)return '';
      const ctrl=new AbortController();
      const timer=setTimeout(()=>ctrl.abort(),ms);
      try{
        const r=await fetch(`${clean}/api/health`,{signal:ctrl.signal,cache:'no-store'});
        if(!r.ok)return '';
        const d=await r.json().catch(()=>null);
        if(d?.ok){
          if(d.apiUrl&&/^https:\/\//i.test(d.apiUrl)){
            try{localStorage.setItem('stevsmedia-tg-api-url-v1',d.apiUrl.replace(/\/+$/,''));}catch{}
          }
          return clean;
        }
      }catch{}finally{clearTimeout(timer);}
      return '';
    };
    // 1. Embedded self-contained Desktop music engine (works on EVERY Windows & macOS PC offline from our server!)
    if(typeof window.stevsmediaDesktop?.getLocalMusicApiUrl==='function'){
      try{
        const embeddedUrl=await window.stevsmediaDesktop.getLocalMusicApiUrl();
        const embHit=await probe(embeddedUrl,1200);
        if(embHit){_globalApiBase=embHit;refreshRegisteredGlobalTrackUrls(embHit);return embHit;}
      }catch{}
    }
    const isLocal=Boolean(window.stevsmediaDesktop)||/^(127\.0\.0\.1|localhost)$/i.test(location.hostname||'');
    if(isLocal){
      const localHit=await probe('http://127.0.0.1:4380',1200);
      if(localHit){_globalApiBase=localHit;refreshRegisteredGlobalTrackUrls(localHit);return localHit;}
    }
    const saved=getTelegramBotApiUrl();
    if(saved&&!forceRefresh){
      const savedHit=await probe(saved,2200);
      if(savedHit){_globalApiBase=savedHit;refreshRegisteredGlobalTrackUrls(savedHit);return savedHit;}
      try{localStorage.removeItem('stevsmedia-tg-api-url-v1');}catch{}
    }
    if(typeof window.stevsDiscoverLiveApiBase==='function'){
      const discovered=await window.stevsDiscoverLiveApiBase(true).catch(()=>'');
      if(discovered){_globalApiBase=discovered;refreshRegisteredGlobalTrackUrls(discovered);return discovered;}
    }
    return '';
  })();
  try{return await _globalApiBasePromise;}finally{_globalApiBasePromise=null;}
}
window.stevsResolveMusicApiBase=resolveGlobalMusicApiBase;

async function fetchItunesClientFallback(q,limit=10){
  try{
    const r=await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=${Math.min(20,limit)}`);
    if(!r.ok)return null;
    const d=await r.json();
    const tracks=[];
    const artistMap=new Map();
    const albumMap=new Map();
    for(const row of (d?.results||[])){
      if(!row.trackId||!row.trackName||!row.artistName)continue;
      const cover=String(row.artworkUrl100||'').replace(/100x100bb/i,'600x600bb');
      const year=Number(String(row.releaseDate||'').slice(0,4))||undefined;
      const tr=registerGlobalTrack({
        id:`it:${row.trackId}`,globalId:String(row.trackId),source:'itunes',
        title:row.trackName,artist:row.artistName,artistId:String(row.artistId||''),
        album:row.collectionName||row.trackName,albumId:String(row.collectionId||''),
        releaseTitle:row.collectionName||row.trackName,
        releaseKey:row.collectionId?`it-album:${row.collectionId}`:`it-track:${row.trackId}`,
        duration:Math.round((Number(row.trackTimeMillis)||0)/1000),
        explicit:String(row.trackExplicitness||'').toLowerCase()==='explicit',
        cover,previewUrl:row.previewUrl||'',year,isGlobal:true
      },'');
      if(tr)tracks.push(tr);
      if(!artistMap.has(row.artistName.toLowerCase())){
        artistMap.set(row.artistName.toLowerCase(),{id:String(row.artistId||row.artistName),name:row.artistName,avatar:cover,fans:0,verified:true,isGlobal:true});
      }
      if(row.collectionId&&!albumMap.has(String(row.collectionId))){
        albumMap.set(String(row.collectionId),{id:String(row.collectionId),title:row.collectionName,artist:row.artistName,cover,year,isGlobal:true,isItunesOnly:true,seedTrackId:tr?.id||''});
      }
    }
    return {query:q,source:'itunes',artists:[...artistMap.values()].slice(0,4),tracks:tracks.slice(0,limit),albums:[...albumMap.values()].slice(0,4)};
  }catch{return null;}
}

async function fetchAudiusClientFallback(q='',limit=12){
  try{
    const url=q
      ? `https://api.audius.co/v1/tracks/search?query=${encodeURIComponent(q)}&limit=${limit}&app_name=StevsMedia`
      : `https://api.audius.co/v1/tracks/trending?limit=${limit}&app_name=StevsMedia`;
    const r=await fetch(url);
    if(!r.ok)return [];
    const d=await r.json();
    return (d?.data||[]).filter(t=>t&&t.id&&t.title&&t.is_streamable!==false).map(t=>{
      const cover=t.artwork?.['480x480']||t.artwork?.['1000x1000']||t.artwork?.['150x150']||'';
      const streamUrl=`https://api.audius.co/v1/tracks/${encodeURIComponent(t.id)}/stream?app_name=StevsMedia`;
      return registerGlobalTrack({
        id:`au:${t.id}`,globalId:String(t.id),source:'audius',
        title:t.title,artist:t.user?.name||t.user?.handle||'Audius Artist',
        album:t.genre||'Свободная музыка · Audius',releaseTitle:t.genre||'Свободная музыка',
        duration:Number(t.duration)||0,cover,directStreamUrl:streamUrl,previewUrl:streamUrl,
        plays:Number(t.play_count)||undefined,rightsTier:'cc',
        licenseLabel:/cc|creative commons|attribution/i.test(t.license||'')?'Без АП · CC':'Свободный каталог',isGlobal:true
      },'');
    }).filter(Boolean);
  }catch{return [];}
}

async function fetchGlobalSearch(query,limit=10,tier='all'){
  const cleanQ=String(query||'').trim();
  const normTier=tier==='cc'?'cc':tier==='licensed'?'licensed':'all';
  if(!cleanQ)return null;
  const apiBase=await resolveGlobalMusicApiBase();
  if(apiBase){
    try{
      const r=await fetch(`${apiBase}/api/music/search?q=${encodeURIComponent(cleanQ)}&limit=${limit}&tier=${normTier}`);
      if(r.ok){
        const d=await r.json();
        if(d?.ok){
          const tracks=(d.tracks||[]).map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
          const ccTracks=(d.ccTracks||[]).map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
          return {query:cleanQ,tier:normTier,source:d.source||'deezer',artists:d.artists||[],tracks,albums:d.albums||[],ccTracks};
        }
      }
    }catch{}
  }
  if(normTier==='cc'){
    const cc=await fetchAudiusClientFallback(cleanQ,limit);
    return {query:cleanQ,tier:'cc',source:'audius',artists:[],tracks:cc,albums:[],ccTracks:cc};
  }
  const [itRes,ccRes]=await Promise.all([
    fetchItunesClientFallback(cleanQ,limit),
    normTier==='all'?fetchAudiusClientFallback(cleanQ,6):Promise.resolve([])
  ]);
  return {...(itRes||{query:cleanQ,source:'itunes',artists:[],tracks:[],albums:[]}),tier:normTier,ccTracks:ccRes||[]};
}

async function fetchFreeMusic(limit=20){
  if(globalFreeMusicCache&&globalFreeMusicCache.tracks?.length)return globalFreeMusicCache;
  if(globalFreeMusicPromise)return globalFreeMusicPromise;
  globalFreeMusicPromise=(async()=>{
    const apiBase=await resolveGlobalMusicApiBase();
    if(apiBase){
      try{
        const r=await fetch(`${apiBase}/api/music/free?limit=${limit}`);
        if(r.ok){
          const d=await r.json();
          if(d?.ok&&Array.isArray(d.tracks)&&d.tracks.length){
            const tracks=d.tracks.map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
            globalFreeMusicCache={tracks,updatedAt:Date.now()};
            return globalFreeMusicCache;
          }
        }
      }catch{}
    }
    const direct=await fetchAudiusClientFallback('',limit);
    if(direct.length){
      globalFreeMusicCache={tracks:direct,updatedAt:Date.now()};
      return globalFreeMusicCache;
    }
    return null;
  })();
  try{return await globalFreeMusicPromise;}finally{globalFreeMusicPromise=null;}
}

async function loadHomeFreeMusic(){
  const sec=$('#homeFreeMusicSection');
  const rail=$('#homeFreeMusicRail');
  if(!sec||!rail)return;
  const data=await fetchFreeMusic(16);
  if(!data||!data.tracks?.length)return;
  const tracks=data.tracks.slice(0,14);
  sec.hidden=false;
  rail.innerHTML=tracks.map((tr,idx)=>{
    const palette=art[(tr.art??idx)%art.length]||art[0];
    const coverStyle=tr.cover?`background-image:url('${esc(tr.cover)}')`:`background:radial-gradient(ellipse at 68% 25%,${palette[1]},transparent 42%),linear-gradient(145deg,${palette[0]},#101114)`;
    return `<article class="home-media-card">
      <button class="home-media-main" data-play-free-track="${esc(tr.id)}" aria-label="Слушать ${esc(tr.title)}">
        <span class="home-media-cover" style="${coverStyle}">
          <span class="global-chart-rank">CC</span>
          ${tr.cover?'':`<span class="cover-glyph">${palette[2]}</span>`}
        </span>
        <b>${esc(tr.title)}</b>
      </button>
      <button type="button" class="home-media-play-btn" data-home-free-track="${esc(tr.id)}" aria-label="Включить ${esc(tr.title)}">${playIconSvg}</button>
      <small class="home-media-artist">${esc(tr.artist)} · Без АП</small>
    </article>`;
  }).join('');
  rail.querySelectorAll('[data-home-free-track],[data-play-free-track]').forEach(btn=>btn.onclick=ev=>{
    ev.stopPropagation();
    const tid=btn.dataset.homeFreeTrack||btn.dataset.playFreeTrack;
    if(tid)playOrToggle(tid,tracks);
  });
  syncAllContextPlayButtons();
}

async function fetchGlobalCharts(limit=20){
  if(globalChartsCache&&globalChartsCache.tracks?.length)return globalChartsCache;
  if(globalChartsPromise)return globalChartsPromise;
  globalChartsPromise=(async()=>{
    const apiBase=await resolveGlobalMusicApiBase();
    if(!apiBase)return null;
    try{
      const r=await fetch(`${apiBase}/api/music/charts?limit=${limit}`);
      if(!r.ok)return null;
      const d=await r.json();
      if(d?.ok&&Array.isArray(d.tracks)&&d.tracks.length){
        const tracks=d.tracks.map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
        globalChartsCache={tracks,artists:d.artists||[],albums:d.albums||[],updatedAt:Date.now()};
        return globalChartsCache;
      }
    }catch{}
    return null;
  })();
  try{return await globalChartsPromise;}finally{globalChartsPromise=null;}
}

async function fetchItunesArtistClientFallback(name='',id=''){
  try{
    const cleanName=String(name||'').trim();
    const numericId=/^\d+$/.test(String(id||''))?String(id):'';
    let artistId=numericId;
    let artistName=cleanName;
    if(!artistId&&cleanName){
      const sr=await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(cleanName)}&media=music&entity=musicArtist&limit=5`);
      if(sr.ok){
        const sd=await sr.json();
        const best=(sd?.results||[]).find(a=>String(a.artistName||'').toLowerCase()===cleanName.toLowerCase())||(sd?.results||[])[0];
        if(best?.artistId){artistId=String(best.artistId);artistName=best.artistName||cleanName;}
      }
    }
    const tracksUrl=artistId
      ? `https://itunes.apple.com/lookup?id=${encodeURIComponent(artistId)}&entity=song&limit=25`
      : `https://itunes.apple.com/search?term=${encodeURIComponent(cleanName)}&media=music&entity=song&limit=25`;
    const albumsUrl=artistId
      ? `https://itunes.apple.com/lookup?id=${encodeURIComponent(artistId)}&entity=album&limit=16`
      : `https://itunes.apple.com/search?term=${encodeURIComponent(cleanName)}&media=music&entity=album&limit=16`;
    const [trRes,alRes]=await Promise.all([fetch(tracksUrl).catch(()=>null),fetch(albumsUrl).catch(()=>null)]);
    const trJson=trRes?.ok?await trRes.json().catch(()=>null):null;
    const alJson=alRes?.ok?await alRes.json().catch(()=>null):null;
    const songs=(trJson?.results||[]).filter(r=>r.wrapperType==='track'&&r.trackId&&r.trackName);
    const albs=(alJson?.results||[]).filter(r=>r.wrapperType==='collection'&&r.collectionId&&r.collectionName);
    if(!songs.length&&!albs.length)return null;
    const finalName=artistName||songs[0]?.artistName||albs[0]?.artistName||cleanName;
    const avatar=String(albs[0]?.artworkUrl100||songs[0]?.artworkUrl100||'').replace(/100x100bb/i,'600x600bb');
    const topTracks=songs.slice(0,25).map(row=>registerGlobalTrack({
      id:`it:${row.trackId}`,globalId:String(row.trackId),source:'itunes',
      title:row.trackName,artist:row.artistName||finalName,artistId:String(row.artistId||artistId||''),
      album:row.collectionName||row.trackName,albumId:String(row.collectionId||''),
      releaseTitle:row.collectionName||row.trackName,
      releaseKey:row.collectionId?`it-album:${row.collectionId}`:`it-track:${row.trackId}`,
      duration:Math.round((Number(row.trackTimeMillis)||0)/1000),
      explicit:String(row.trackExplicitness||'').toLowerCase()==='explicit',
      cover:String(row.artworkUrl100||'').replace(/100x100bb/i,'600x600bb'),
      previewUrl:row.previewUrl||'',year:Number(String(row.releaseDate||'').slice(0,4))||undefined,isGlobal:true
    },_globalApiBase)).filter(Boolean);
    const albums=albs.slice(0,16).map(a=>({
      id:String(a.collectionId),title:a.collectionName,artist:a.artistName||finalName,
      cover:String(a.artworkUrl100||'').replace(/100x100bb/i,'600x600bb'),
      year:Number(String(a.releaseDate||'').slice(0,4))||undefined,
      type:Number(a.trackCount)>=6?'album':'single',isGlobal:true,isItunesOnly:true
    }));
    return {
      artist:{id:artistId||finalName,name:finalName,avatar,fans:0,verified:true,isGlobal:true},
      topTracks,albums,related:[]
    };
  }catch{return null;}
}

async function fetchItunesAlbumClientFallback(albumId){
  try{
    const clean=String(albumId||'').replace(/^(?:dz-album:|it-album:)/,'').trim();
    if(!/^\d+$/.test(clean))return null;
    const r=await fetch(`https://itunes.apple.com/lookup?id=${encodeURIComponent(clean)}&entity=song`);
    if(!r.ok)return null;
    const d=await r.json();
    const rows=d?.results||[];
    const col=rows.find(x=>x.wrapperType==='collection');
    const songs=rows.filter(x=>x.wrapperType==='track'&&x.trackId&&x.trackName);
    if(!col&&!songs.length)return null;
    const cover=String(col?.artworkUrl100||songs[0]?.artworkUrl100||'').replace(/100x100bb/i,'600x600bb');
    const year=Number(String(col?.releaseDate||songs[0]?.releaseDate||'').slice(0,4))||undefined;
    const tracks=songs.map(row=>registerGlobalTrack({
      id:`it:${row.trackId}`,globalId:String(row.trackId),source:'itunes',
      title:row.trackName,artist:row.artistName||col?.artistName||'Artist',artistId:String(row.artistId||''),
      album:col?.collectionName||row.collectionName||row.trackName,albumId:clean,
      releaseTitle:col?.collectionName||row.collectionName||row.trackName,
      releaseKey:`it-album:${clean}`,duration:Math.round((Number(row.trackTimeMillis)||0)/1000),
      explicit:String(row.trackExplicitness||'').toLowerCase()==='explicit',
      cover:String(row.artworkUrl100||'').replace(/100x100bb/i,'600x600bb')||cover,
      previewUrl:row.previewUrl||'',year,isGlobal:true
    },_globalApiBase)).filter(Boolean);
    return {
      album:{id:clean,title:col?.collectionName||tracks[0]?.album||'Альбом',artist:col?.artistName||tracks[0]?.artist||'Artist',cover,year,type:tracks.length>=6?'album':'single',isGlobal:true},
      tracks
    };
  }catch{return null;}
}

async function fetchGlobalArtist(name='',id=''){
  const cacheKey=id?`id:${id}`:`name:${String(name||'').trim().toLowerCase()}`;
  if(globalArtistCache.has(cacheKey))return globalArtistCache.get(cacheKey);
  const apiBase=await resolveGlobalMusicApiBase();
  if(apiBase){
    try{
      const qs=new URLSearchParams();
      if(id)qs.set('id',String(id));
      if(name)qs.set('name',String(name));
      const r=await fetch(`${apiBase}/api/music/artist?${qs.toString()}`);
      if(r.ok){
        const d=await r.json();
        if(d?.ok&&d.artist){
          const topTracks=(d.topTracks||[]).map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
          const payload={artist:d.artist,topTracks,albums:d.albums||[],related:d.related||[]};
          if(d.artist.id)globalArtistCache.set(`id:${d.artist.id}`,payload);
          if(d.artist.name)globalArtistCache.set(`name:${d.artist.name.toLowerCase()}`,payload);
          return payload;
        }
      }
    }catch{}
  }
  // Client-side direct iTunes fallback so Artist Profiles NEVER break even if tunnel is temporarily unreachable!
  const fb=await fetchItunesArtistClientFallback(name,id);
  if(fb){
    globalArtistCache.set(cacheKey,fb);
    if(fb.artist?.name)globalArtistCache.set(`name:${fb.artist.name.toLowerCase()}`,fb);
    return fb;
  }
  return null;
}

async function fetchGlobalAlbum(albumId){
  const cleanId=String(albumId||'').replace(/^(?:dz-album:|it-album:)/,'').trim();
  if(!cleanId)return null;
  if(globalAlbumCache.has(cleanId))return globalAlbumCache.get(cleanId);
  const apiBase=await resolveGlobalMusicApiBase();
  if(apiBase){
    try{
      const r=await fetch(`${apiBase}/api/music/album?id=${encodeURIComponent(cleanId)}`);
      if(r.ok){
        const d=await r.json();
        if(d?.ok&&d.album){
          const tracks=(d.tracks||[]).map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
          const payload={album:d.album,tracks};
          globalAlbumCache.set(cleanId,payload);
          return payload;
        }
      }
    }catch{}
  }
  const fb=await fetchItunesAlbumClientFallback(cleanId);
  if(fb){globalAlbumCache.set(cleanId,fb);return fb;}
  return null;
}

function prefetchGlobalTrack(track){
  if(!track||!track.isGlobal||!_globalApiBase)return;
  if(String(track.id||'').startsWith('au:'))return;
  try{
    const qs=new URLSearchParams({id:track.id,title:track.title,artist:track.artist,duration:String(Math.round(track.duration||0))});
    fetch(`${_globalApiBase}/api/music/prefetch?${qs.toString()}`).catch(()=>{});
  }catch{}
}
const _prefetchedTrackIds=new Set();
let _hoverPrefetchTimer=0;
function prefetchGlobalTrackOnce(track){
  if(!track||!track.isGlobal||!_globalApiBase||_prefetchedTrackIds.has(track.id))return;
  _prefetchedTrackIds.add(track.id);
  if(_prefetchedTrackIds.size>180)_prefetchedTrackIds.clear();
  prefetchGlobalTrack(track);
}
function prefetchGlobalTrackBatch(tracks=[]){
  if(!_globalApiBase||!Array.isArray(tracks)||!tracks.length)return;
  const items=tracks
    .filter(t=>t&&t.isGlobal&&!String(t.id||'').startsWith('au:')&&!_prefetchedTrackIds.has(t.id))
    .slice(0,6)
    .map(t=>{_prefetchedTrackIds.add(t.id);return {id:t.id,title:t.title,artist:t.artist,duration:Math.round(t.duration||0),previewUrl:t.previewUrl||''};});
  if(!items.length)return;
  fetch(`${_globalApiBase}/api/music/prefetch-batch`,{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({tracks:items})
  }).catch(()=>{});
}
function isStaleTunnelUrl(url){
  const s=String(url||'').trim();
  if(!s||!s.includes('/api/music/stream'))return false;
  if(!_globalApiBase)return true;
  try{return new URL(s).origin!==new URL(_globalApiBase).origin;}catch{return true;}
}
// Silent hover prefetch: resolves full studio stream while cursor hovers a track row/card -> ~200ms start on click!
document.addEventListener('pointerenter',ev=>{
  const node=ev.target?.closest?.('[data-play-track],[data-row-track-id],[data-play-global-chart-fallback],[data-home-free-track]');
  if(!node||!_globalApiBase)return;
  const tid=node.dataset?.playTrack||node.dataset?.rowTrackId||node.dataset?.playGlobalChartFallback||node.dataset?.homeFreeTrack||'';
  if(!tid||_prefetchedTrackIds.has(tid))return;
  clearTimeout(_hoverPrefetchTimer);
  _hoverPrefetchTimer=setTimeout(()=>{
    const tr=trackById(tid);
    if(tr?.isGlobal)prefetchGlobalTrackOnce(tr);
  },130);
},{capture:true,passive:true});
// Re-validate live tunnel silently when returning to a sleeping browser tab
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&!window.stevsmediaDesktop?.getLocalMusicApiUrl){
    void resolveGlobalMusicApiBase(true).then(base=>{
      if(base)refreshRegisteredGlobalTrackUrls(base);
    }).catch(()=>{});
  }
});

function openGlobalAlbum(albumId){
  const clean=String(albumId||'').replace(/^dz-album:/,'').trim();
  if(!clean)return;
  openAlbumTrackId=`dz-album:${clean}`;
  setPage('album');
}

async function loadHomeGlobalCharts(){
  const sec=$('#homeGlobalChartsSection');
  const rail=$('#homeGlobalChartsRail');
  if(!sec||!rail)return;
  const data=await fetchGlobalCharts(18);
  if(!data||!data.tracks?.length)return;
  const tracks=data.tracks.slice(0,16);
  prefetchGlobalTrackBatch(tracks.slice(0,4));
  sec.hidden=false;
  rail.innerHTML=tracks.map((tr,idx)=>{
    const palette=art[(tr.art??idx)%art.length]||art[0];
    const coverStyle=tr.cover?`background-image:url('${esc(tr.cover)}')`:`background:radial-gradient(ellipse at 68% 25%,${palette[1]},transparent 42%),linear-gradient(145deg,${palette[0]},#101114)`;
    return `<article class="home-media-card">
      <button class="home-media-main" data-open-global-chart-album="${esc(tr.albumId||'')}" data-play-global-chart-fallback="${esc(tr.id)}" aria-label="${esc(tr.title)}">
        <span class="home-media-cover" style="${coverStyle}">
          <span class="global-chart-rank">#${idx+1}</span>
          ${tr.cover?'':`<span class="cover-glyph">${palette[2]}</span>`}
        </span>
        <b>${esc(tr.title)}</b>
      </button>
      <button type="button" class="home-media-play-btn" data-home-global-track="${esc(tr.id)}" aria-label="Включить ${esc(tr.title)}">${playIconSvg}</button>
      <small class="home-media-artist">${artistCardLinksHtml(tr.artist)}</small>
    </article>`;
  }).join('');
  rail.querySelectorAll('[data-home-global-track]').forEach(btn=>btn.onclick=ev=>{
    ev.stopPropagation();
    playOrToggle(btn.dataset.homeGlobalTrack,tracks);
  });
  rail.querySelectorAll('[data-open-global-chart-album]').forEach(btn=>btn.onclick=()=>{
    const albId=btn.dataset.openGlobalChartAlbum;
    if(albId)openGlobalAlbum(albId);
    else playOrToggle(btn.dataset.playGlobalChartFallback,tracks);
  });
  syncAllContextPlayButtons();
}

async function renderGlobalArtistPage(name,globalId=''){
  const box=$('#artistDetail');if(!box)return;
  const cacheKey=globalId?`id:${globalId}`:`name:${String(name||'').trim().toLowerCase()}`;
  const cached=globalArtistCache.get(cacheKey);
  if(!cached){
    box.innerHTML=`
      <section class="artist-hero artist-hero-spotify">
        <div class="artist-hero-inner">
          <div class="artist-hero-avatar-wrap"><span class="artist-hero-avatar-letter">${esc((name||'M').slice(0,1).toUpperCase())}</span></div>
          <div class="artist-hero-content">
            <h1>${esc(name)}</h1>
            <p class="artist-listeners-line">Загружаем профиль из мирового каталога…</p>
          </div>
        </div>
      </section>
      <div class="global-loading-box"><span class="search-pop-spinner"></span><span>Загружаем треки и дискографию ${esc(name)}…</span></div>`;
    const fetched=await fetchGlobalArtist(name,globalId);
    if(!$('#page-artist')?.classList.contains('active')||openArtistName!==name)return;
    if(!fetched){
      box.innerHTML=`<div class="empty-note">Не удалось загрузить профиль «${esc(name)}». Проверь соединение с сервером StevsMedia.</div>`;
      return;
    }
  }
  const data=globalArtistCache.get(cacheKey)||globalArtistCache.get(`name:${String(name||'').trim().toLowerCase()}`);
  if(!data)return;
  const artInfo=data.artist;
  const artistDisplayName=artInfo.name||name;
  const tracks=data.topTracks||[];
  const albums=data.albums||[];
  const related=data.related||[];
  const expandLevel=Number(box.dataset.expanded||'0');
  const visibleLimit=expandLevel===0?5:expandLevel===1?15:tracks.length;
  const top=tracks.slice(0,visibleLimit);
  const discogTab=box.dataset.discogTab||'popular';
  const albumsOnly=albums.filter(a=>a.recordType==='album');
  const singlesOnly=albums.filter(a=>a.recordType!=='album');
  const activeDiscog=discogTab==='albums'?albumsOnly:discogTab==='singles'?singlesOnly:albums;
  const visibleDiscog=activeDiscog.slice(0,14);
  const followed=followedArtists().has(artistDisplayName);
  const listeners=artInfo.monthlyListeners||artInfo.fans||0;
  const isPlayingArtist=!audio.paused&&tracks.some(t=>t.id===activeTrackId);
  const expandLabel=expandLevel===0?'Ещё':(expandLevel===1&&tracks.length>15?`Показать все (${tracks.length})`:'Свернуть');

  box.innerHTML=`
    <section class="artist-hero artist-hero-spotify ${artInfo.banner?'has-fog-banner':''}" style="--artist-hero-image:${artInfo.banner?`url('${esc(artInfo.banner)}')`:'none'}">
      <div class="artist-hero-fog artist-hero-fog-a" aria-hidden="true"></div>
      <div class="artist-hero-fog artist-hero-fog-b" aria-hidden="true"></div>
      <div class="artist-hero-inner">
        <div class="artist-hero-avatar-wrap" aria-hidden="true">
          ${artInfo.avatar?`<img class="artist-hero-avatar" src="${esc(artInfo.avatar)}" alt="${esc(artistDisplayName)}">`:`<span class="artist-hero-avatar-letter">${esc(artistDisplayName.slice(0,1).toUpperCase())}</span>`}
          <span class="artist-avatar-mist"></span>
        </div>
        <div class="artist-hero-content">
          <h1>${esc(artistDisplayName)}</h1>
          <div class="artist-verified">
            ${verifiedSealSvg}
            <span>Подтверждённый исполнитель · Мировой каталог</span>
          </div>
          ${listeners?`<p class="artist-listeners-line">${esc(formatShortListeners(listeners))}</p>`:''}
        </div>
      </div>
    </section>

    <div class="artist-toolbar spotify-toolbar">
      <button class="large-play spotify-play-btn" id="artistPlay" aria-label="${isPlayingArtist?'Пауза':'Слушать исполнителя'}">${isPlayingArtist?pauseIconSvg:playIconSvg}</button>
      <button class="control-button spotify-tb-icon ${shuffled?'selected':''}" id="artistShuffle" aria-label="Перемешать треки">${shuffleIconSvg(shuffleMode===2)}</button>
      <button class="artist-follow-button ${followed?'following':''}" id="artistFollow">${followed?'Уже подписаны':'Подписаться'}</button>
    </div>

    <section class="artist-popular">
      <div class="section-heading"><div><h2>Популярные треки</h2></div></div>
      <div class="artist-track-list spotify-artist-rows">
        ${top.length?top.map((track,index)=>row(track,index,{favoriteButton:true,plays:track.plays})).join(''):'<p class="empty-note">Популярные треки не найдены.</p>'}
      </div>
      ${tracks.length>5?`<button class="artist-expand-button" id="artistExpand">${expandLabel}</button>`:''}
    </section>

    ${albums.length?`
      <section class="artist-discography">
        <div class="section-heading artist-discog-head"><div><h2>Дискография</h2></div></div>
        <div class="artist-discog-pills" role="tablist">
          <button type="button" class="${discogTab==='popular'?'selected':''}" data-discog-tab="popular">Все релизы (${albums.length})</button>
          ${albumsOnly.length?`<button type="button" class="${discogTab==='albums'?'selected':''}" data-discog-tab="albums">Альбомы (${albumsOnly.length})</button>`:''}
          ${singlesOnly.length?`<button type="button" class="${discogTab==='singles'?'selected':''}" data-discog-tab="singles">Синглы и EP (${singlesOnly.length})</button>`:''}
        </div>
        <div class="artist-discog-grid">
          ${visibleDiscog.map(alb=>{
            const relBg=alb.cover?`background-image:url('${esc(alb.cover)}')`:`linear-gradient(145deg,#252830,#101114)`;
            const typeText=alb.recordType==='single'?'Сингл':alb.recordType==='ep'?'EP':'Альбом';
            const metaLine=`${alb.year?`${alb.year} · `:''}${typeText}`;
            return `<article class="home-media-card artist-album-card">
              <button type="button" class="home-media-main" data-open-global-album="${esc(alb.id)}">
                <span class="home-media-cover" style="${relBg}"></span>
                <b>${esc(alb.title)}</b>
              </button>
              <small class="home-media-artist">${esc(metaLine)}</small>
            </article>`;
          }).join('')}
        </div>
      </section>`:''}

    ${related.length?`
      <section class="artist-related-section">
        <div class="section-heading"><div><h2>Поклонникам также нравится</h2></div></div>
        <div class="artist-related-grid">
          ${related.map(r=>`
            <article class="home-artist-card">
              <button type="button" class="home-artist-main" data-open-related-artist="${esc(r.name)}" data-related-artist-id="${esc(r.id)}">
                <span class="home-artist-avatar" style="${r.avatar?`background-image:url('${esc(r.avatar)}')`:''}">${r.avatar?'':esc(r.name.slice(0,1).toUpperCase())}</span>
                <b>${esc(r.name)}</b>
              </button>
              <small class="home-artist-role">Исполнитель</small>
            </article>
          `).join('')}
        </div>
      </section>`:''}`;

  $('#artistPlay')?.addEventListener('click',()=>{
    if(!tracks.length)return;
    toggleContextPlayback(tracks,{artist:artistDisplayName,contextKey:`artist:${artistDisplayName.toLowerCase()}`,sourceLabel:`${artistDisplayName} · Популярное`});
  });
  $('#artistShuffle')?.addEventListener('click',()=>tracks.length&&toggleShuffleFor(tracks));
  $('#artistFollow')?.addEventListener('click',()=>{toggleArtistFollow(artistDisplayName);renderArtistPage();});
  $('#artistExpand')?.addEventListener('click',()=>{
    const next=expandLevel===0?1:(expandLevel===1&&tracks.length>15?2:0);
    box.dataset.expanded=String(next);
    renderArtistPage();
  });
  $$('#artistDetail [data-discog-tab]').forEach(btn=>btn.onclick=()=>{box.dataset.discogTab=btn.dataset.discogTab;renderArtistPage();});
  $$('#artistDetail [data-play-track]').forEach(b=>b.onclick=()=>playOrToggle(b.dataset.playTrack,tracks));
  $$('#artistDetail [data-add-track]').forEach(b=>b.onclick=()=>openAddTrackDialog(b.dataset.addTrack));
  $$('#artistDetail [data-toggle-favorite]').forEach(b=>b.onclick=()=>{toggleFavoriteTrack(b.dataset.toggleFavorite);renderArtistPage();});
  $$('#artistDetail [data-open-global-album]').forEach(b=>b.onclick=()=>openGlobalAlbum(b.dataset.openGlobalAlbum));
  $$('#artistDetail [data-open-related-artist]').forEach(b=>b.onclick=()=>openArtist(b.dataset.openRelatedArtist,{globalArtistId:b.dataset.relatedArtistId}));
  syncAllContextPlayButtons();
}

async function renderGlobalAlbumDetail(albumId){
  const box=$('#albumDetail');if(!box)return;
  const cached=globalAlbumCache.get(albumId);
  if(!cached){
    box.innerHTML=`<div class="global-loading-box"><span class="search-pop-spinner"></span><span>Загружаем альбом из мирового каталога…</span></div>`;
    const fetched=await fetchGlobalAlbum(albumId);
    if(!$('#page-album')?.classList.contains('active')||openAlbumTrackId!==`dz-album:${albumId}`)return;
    if(!fetched){
      box.innerHTML='<div class="empty-note">Альбом не найден или сервер StevsMedia недоступен.</div>';
      return;
    }
  }
  const data=globalAlbumCache.get(albumId);
  if(!data)return;
  const alb=data.album;
  const tracks=data.tracks||[];
  const artist=alb.artist||'Исполнитель';
  const following=followedArtists().has(artist);
  const coverStyle=alb.cover?`background-image:url('${esc(alb.cover)}')`:`linear-gradient(145deg,#252830,#101114)`;
  const isPlayingRel=!audio.paused&&tracks.some(x=>x.id===activeTrackId);
  const eyebrowText=`${alb.recordType==='single'?'СИНГЛ':alb.recordType==='ep'?'EP':'АЛЬБОМ'}${alb.year?` · ${alb.year}`:''}`;
  const totalSec=tracks.reduce((sum,x)=>sum+(x.duration||0),0);

  box.innerHTML=`
    <section class="album-hero">
      <div class="album-cover-large" style="${coverStyle}"></div>
      <div>
        <p class="eyebrow">${esc(eyebrowText)}</p>
        <h1>${esc(alb.title)}</h1>
        <p class="album-byline">
          <button type="button" class="artist-link" id="globalAlbumArtistLink">${esc(artist)}</button>
          · ${trackCountLabel(tracks.length)} · ${formatTime(totalSec)}
          ${alb.label?` · ${esc(alb.label)}`:''}
        </p>
      </div>
    </section>
    <div class="album-toolbar spotify-toolbar">
      <button class="large-play spotify-play-btn" id="albumPlay" aria-label="${isPlayingRel?'Пауза':'Слушать альбом'}">${isPlayingRel?pauseIconSvg:playIconSvg}</button>
      <button class="control-button spotify-tb-icon ${shuffleMode>0?'selected':''}" id="albumShuffle" title="Перемешать">${shuffleIconSvg(shuffleMode===2)}</button>
      <button class="artist-follow-button ${following?'following':''}" id="albumFollow">${following?'Уже подписаны':'Подписаться'}</button>
    </div>
    <div class="track-table-head release-table-head"><span>#</span><span>Название</span><span>Прослушивания</span><span>Длительность</span><span></span></div>
    <div class="release-version-rows">${tracks.map((track,i)=>row(track,i,{favoriteButton:true,plays:track.plays})).join('')}</div>`;

  $('#globalAlbumArtistLink')?.addEventListener('click',()=>openArtist(artist,{globalArtistId:alb.artistId||''}));
  $('#albumPlay')?.addEventListener('click',()=>tracks.length&&toggleContextPlayback(tracks,{contextKey:`release:dz-album:${albumId}`,sourceLabel:alb.title}));
  $('#albumShuffle')?.addEventListener('click',()=>tracks.length&&toggleShuffleFor(tracks));
  $('#albumFollow')?.addEventListener('click',()=>{toggleArtistFollow(artist);renderAlbumDetail();});
  $$('#albumDetail [data-play-track]').forEach(b=>b.onclick=()=>playOrToggle(b.dataset.playTrack,tracks));
  $$('#albumDetail [data-add-track]').forEach(b=>b.onclick=()=>openAddTrackDialog(b.dataset.addTrack));
  $$('#albumDetail [data-toggle-favorite]').forEach(b=>b.onclick=()=>{toggleFavoriteTrack(b.dataset.toggleFavorite);renderAlbumDetail();});
  syncAllContextPlayButtons();
}

function getGlobalTrackById(id){
  const t=globalTrackRegistry.get(id);
  if(!t)return null;
  if(_globalApiBase&&(!t.src||!t.src.startsWith(_globalApiBase))){
    t.src=buildGlobalStreamUrl(t,_globalApiBase);
  }
  return t;
}

// ─── Persistent User-Uploaded Local Tracks ("Загруженные треки" via IndexedDB) ───
const uploadedTracksId='uploaded-tracks';
const UPLOADED_DB_NAME='stevsmedia-uploads-v1';
const UPLOADED_STORE_NAME='files';
let uploadedTracksList=[];

function openUploadsDb(){
  return new Promise((resolve,reject)=>{
    if(typeof indexedDB==='undefined'){resolve(null);return;}
    const req=indexedDB.open(UPLOADED_DB_NAME,1);
    req.onupgradeneeded=()=>{
      const db=req.result;
      if(!db.objectStoreNames.contains(UPLOADED_STORE_NAME)){
        db.createObjectStore(UPLOADED_STORE_NAME,{keyPath:'id'});
      }
    };
    req.onsuccess=()=>resolve(req.result);
    req.onerror=()=>reject(req.error);
  });
}

function normalizeUploadedRecord(rec){
  if(!rec||!rec.id)return null;
  const url=rec.blob instanceof Blob?URL.createObjectURL(rec.blob):(rec.objectUrl||rec.src||'');
  return {
    id:rec.id,
    title:rec.title||'Локальный трек',
    artist:rec.artist||'Загруженный файл',
    album:rec.album||'Загруженные треки',
    releaseTitle:'Загруженные треки',
    releaseKey:`upload:${rec.id}`,
    duration:Number(rec.duration)||0,
    cover:rec.cover||'',
    src:url,
    objectUrl:url,
    name:rec.fileName||rec.title,
    mimeType:rec.mimeType||'audio/mpeg',
    addedAt:rec.addedAt||new Date().toISOString(),
    isLocalUpload:true,
    isOfflineReady:true,
    rightsType:'unknown',
    style:'Загруженные',
    art:Math.abs(rec.id.split('').reduce((a,c)=>((a<<5)-a)+c.charCodeAt(0),0))%art.length
  };
}

async function hydrateUploadedTracks(){
  try{
    const db=await openUploadsDb();
    if(!db)return;
    const rows=await new Promise((resolve,reject)=>{
      const tx=db.transaction(UPLOADED_STORE_NAME,'readonly');
      const req=tx.objectStore(UPLOADED_STORE_NAME).getAll();
      req.onsuccess=()=>resolve(Array.isArray(req.result)?req.result:[]);
      req.onerror=()=>reject(req.error);
    });
    uploadedTracksList.forEach(t=>{if(t.objectUrl?.startsWith('blob:'))try{URL.revokeObjectURL(t.objectUrl);}catch{}});
    uploadedTracksList=rows
      .sort((a,b)=>String(b.addedAt||'').localeCompare(String(a.addedAt||'')))
      .map(normalizeUploadedRecord)
      .filter(Boolean);
    uploadedTracksList.forEach(t=>offlineTrackIds.add(t.id));
    renderPlaylistNav();
    if($('#page-playlist')?.classList.contains('active')&&openPlaylistId===uploadedTracksId)renderPlaylistDetail();
  }catch(e){console.warn('Uploaded tracks hydration skipped:',e);}
}

function probeAudioBlobDuration(blob){
  return new Promise(resolve=>{
    try{
      const tmpUrl=URL.createObjectURL(blob);
      const a=new Audio();
      a.preload='metadata';
      const done=dur=>{
        try{URL.revokeObjectURL(tmpUrl);}catch{}
        resolve(Number.isFinite(dur)&&dur>0?Math.round(dur):0);
      };
      const timer=setTimeout(()=>done(0),4000);
      a.onloadedmetadata=()=>{clearTimeout(timer);done(a.duration);};
      a.onerror=()=>{clearTimeout(timer);done(0);};
      a.src=tmpUrl;
    }catch{resolve(0);}
  });
}

function parseUploadedFilename(rawName=''){
  const base=String(rawName||'').replace(/\.[a-z0-9]{2,5}$/i,'').replace(/_/g,' ').trim();
  const m=base.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if(m)return {artist:m[1].trim(),title:m[2].trim()};
  return {artist:'Загруженный файл',title:base||'Мой трек'};
}

async function uploadLocalAudioFiles(fileList){
  const files=[...(fileList||[])].filter(f=>f&&(f.type?.startsWith('audio/')||/\.(mp3|wav|flac|m4a|ogg|aac|opus|webm)$/i.test(f.name||'')));
  if(!files.length){toast('Выбери аудиофайл (MP3, WAV, FLAC, M4A, OGG).');return 0;}
  const db=await openUploadsDb().catch(()=>null);
  let added=0;
  for(const file of files){
    const {artist,title}=parseUploadedFilename(file.name);
    const duration=await probeAudioBlobDuration(file);
    const id=`upload:${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;
    const rec={
      id,title,artist,album:'Загруженные треки',duration,
      size:file.size||0,mimeType:file.type||'audio/mpeg',fileName:file.name||`${title}.mp3`,
      addedAt:new Date().toISOString(),blob:file
    };
    if(db){
      await new Promise((resolve,reject)=>{
        const tx=db.transaction(UPLOADED_STORE_NAME,'readwrite');
        tx.objectStore(UPLOADED_STORE_NAME).put(rec);
        tx.oncomplete=()=>resolve();
        tx.onerror=()=>reject(tx.error);
      }).catch(()=>{});
    }
    const norm=normalizeUploadedRecord(rec);
    if(norm){
      uploadedTracksList.unshift(norm);
      offlineTrackIds.add(norm.id);
      added++;
    }
  }
  if(added){
    renderPlaylistNav();
    openPlaylistId=uploadedTracksId;
    openPlaylistSnapshot=null;
    setPage('playlist');
    renderPlaylistDetail();
    toast(`Загружено ${trackCountLabel(added)} в «Загруженные треки»`);
  }
  return added;
}

async function deleteUploadedTrack(trackId){
  const idx=uploadedTracksList.findIndex(t=>t.id===trackId);
  if(idx<0)return;
  const removed=uploadedTracksList[idx];
  if(removed.objectUrl?.startsWith('blob:'))try{URL.revokeObjectURL(removed.objectUrl);}catch{}
  uploadedTracksList.splice(idx,1);
  offlineTrackIds.delete(trackId);
  state.favorites=state.favorites.filter(id=>id!==trackId);
  try{
    const db=await openUploadsDb();
    if(db){
      await new Promise(resolve=>{
        const tx=db.transaction(UPLOADED_STORE_NAME,'readwrite');
        tx.objectStore(UPLOADED_STORE_NAME).delete(trackId);
        tx.oncomplete=()=>resolve();
        tx.onerror=()=>resolve();
      });
    }
  }catch{}
  save();
  renderPlaylistNav();
  if($('#page-playlist')?.classList.contains('active')&&openPlaylistId===uploadedTracksId)renderPlaylistDetail();
  toast(`Удалён трек «${removed.title}»`);
}

function buildUploadedTracksPlaylist(){
  return {
    id:uploadedTracksId,
    name:'Загруженные треки',
    subtitle:`Локальные файлы · ${trackCountLabel(uploadedTracksList.length)}`,
    description:'Твои собственные MP3, WAV, FLAC и M4A треки — сохраняются прямо на этом устройстве и работают офлайн.',
    art:3,
    synthetic:true,
    isUploadedCollection:true,
    trackIds:uploadedTracksList.map(t=>t.id),
    trackAddedAt:Object.fromEntries(uploadedTracksList.map(t=>[t.id,t.addedAt]))
  };
}
window.stevsUploadLocalFiles=uploadLocalAudioFiles;
window.stevsOpenUploadedTracks=()=>{openPlaylistId=uploadedTracksId;openPlaylistSnapshot=null;setPage('playlist');renderPlaylistDetail();};

// ─── Unified Spotify / Yandex / YouTube / CSV Collection Importer Hook ───
window.stevsImportTracksToLibrary=async function({tracks=[],topArtists=[],service='spotify',platform='Импорт',title='Импортированная коллекция',cover='',addToFavorites=true,createPlaylist=true,adaptTaste=true}={}){
  const apiBase=await resolveGlobalMusicApiBase().catch(()=>_globalApiBase||'');
  const registered=[];
  for(const raw of (Array.isArray(tracks)?tracks:[])){
    const reg=registerGlobalTrack({...raw,isGlobal:true},apiBase);
    if(reg){
      persistGlobalTrack(reg);
      registered.push(reg);
    }
  }
  const ids=registered.map(t=>t.id);
  let favAdded=0;
  if(addToFavorites&&ids.length){
    const favSet=new Set(state.favorites);
    for(const id of ids){
      if(!favSet.has(id)){state.favorites.push(id);favSet.add(id);clearSyncDeleted('favorites',id);favAdded++;}
    }
  }
  let createdPlId='';
  if(createPlaylist&&ids.length){
    createdPlId=`import-${String(service||'music').replace(/[^a-z0-9]/gi,'')}-${Date.now().toString(36)}`;
    const nowIso=new Date().toISOString();
    state.playlists.push({
      id:createdPlId,
      name:title||`Импорт (${platform})`,
      subtitle:`Перенесено из ${platform} · ${trackCountLabel(ids.length)}`,
      cover:cover||registered[0]?.cover||'',
      art:2,
      trackIds:ids,
      trackAddedAt:Object.fromEntries(ids.map(id=>[id,nowIso]))
    });
    clearSyncDeleted('playlists',createdPlId);
  }
  const artistNames=(Array.isArray(topArtists)&&topArtists.length?topArtists.map(a=>typeof a==='string'?a:a?.name):registered.map(t=>String(t.artist||'').split(/[,&]/)[0].trim())).filter(Boolean);
  if(adaptTaste&&artistNames.length){
    try{
      const prev=JSON.parse(localStorage.getItem('stevsmedia-imported-taste-v1')||'{}');
      const merged=[...new Set([...artistNames,...(prev.artists||[])])].slice(0,32);
      localStorage.setItem('stevsmedia-imported-taste-v1',JSON.stringify({service,artists:merged,updatedAt:Date.now()}));
    }catch{}
    artistNames.slice(0,12).forEach((nm,i)=>recordTasteSignal({artist:nm,weight:Math.max(3,9-i*0.5)}));
  }
  save();
  renderLibrary();
  renderPlaylistNav();
  renderQuick();
  renderQuickAccess();
  renderHomeRails();
  scheduleCloudSave();
  if(adaptTaste){
    void syncGlobalRecommendations(true);
    void syncGlobalHomeFeed(true);
  }
  return {ok:true,importedCount:ids.length,favAdded,createdPlId};
};

function trackById(id){return uploadedTracksList.find(t=>t.id===id)||state.tracks.find(t=>t.id===id)||importedTracks.find(t=>t.id===id)||releaseVersionTracks.find(t=>t.id===id)||getTelegramDownloadTracks().find(t=>t.id===id)||playlistCustomTrackById(id)||getGlobalTrackById(id)}
let offlineDbPromise=null,offlineTrackIds=new Set(),offlineBusyIds=new Set(),trackMenuTrackId=null;
function isAppOnline(){return typeof navigator==='undefined'||navigator.onLine!==false;}
function isTrackAvailableOffline(track){return Boolean(track&&(offlineTrackIds.has(track.id)||track.isLocalUpload||String(track.id||'').startsWith('local-')));}
function offlineCircleIconSvg(downloaded=false){
  if(downloaded){
    return '<svg class="download-icon is-downloaded-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"></circle><path d="M12 7v7.4m-3-2.9 3 3 3-3" fill="none" stroke="#090a0e" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"></path></svg>';
  }
  return downloadIconSvg;
}
function syncCollectionOfflineBtn(btn,tracks=[]){
  if(!btn)return;
  const list=Array.isArray(tracks)?tracks.filter(Boolean):[];
  const downloadedCount=list.filter(t=>offlineTrackIds.has(t.id)).length;
  const allSaved=list.length>0&&downloadedCount===list.length;
  const someSaved=downloadedCount>0&&downloadedCount<list.length;
  btn.classList.toggle('is-downloaded',allSaved);
  btn.classList.toggle('is-partial',someSaved);
  btn.setAttribute('aria-pressed',String(allSaved));
  btn.innerHTML=offlineCircleIconSvg(allSaved);
  btn.title=allSaved?`Скачано офлайн (${downloadedCount}/${list.length}) · Нажми, чтобы удалить`:someSaved?`Скачано ${downloadedCount} из ${list.length} · Нажми, чтобы скачать остальные`:'Скачать для офлайн-прослушивания';
  btn.setAttribute('aria-label',btn.title);
}
function syncOfflineStatusUi(){
  const offline=!isAppOnline();
  document.body.classList.toggle('is-offline',offline);
  const banner=$('#offlineStatusBanner');
  if(banner){
    banner.hidden=!offline;
    const cnt=$('#offlineStatusCount');
    if(cnt)cnt.textContent=`Скачано: ${offlineTrackIds.size}`;
  }
}
function syncOfflineRowDom(trackId){
  if(!trackId)return;
  const saved=offlineTrackIds.has(trackId);
  const busy=offlineBusyIds.has(trackId);
  const tr=trackById(trackId);
  const ready=isTrackAvailableOffline(tr);
  $$(`[data-toggle-offline="${CSS.escape(trackId)}"]`).forEach(btn=>{
    btn.classList.toggle('is-downloaded',saved);
    btn.classList.toggle('is-downloading',busy);
    btn.disabled=busy;
    btn.innerHTML=offlineCircleIconSvg(saved);
    btn.title=busy?'Скачивание…':saved?'Скачано офлайн · Нажми, чтобы удалить':'Скачать трек для офлайн';
    btn.setAttribute('aria-label',btn.title);
    btn.setAttribute('aria-pressed',String(saved));
  });
  $$(`[data-row-track-id="${CSS.escape(trackId)}"]`).forEach(rowEl=>{
    rowEl.classList.toggle('is-offline-ready',ready);
    rowEl.classList.toggle('is-online-only',!ready);
  });
}
function syncAllOfflineButtons(){
  syncOfflineStatusUi();
  $$('[data-row-track-id]').forEach(rowEl=>{
    const tid=rowEl.dataset.rowTrackId;
    if(!tid)return;
    const ready=isTrackAvailableOffline(trackById(tid));
    rowEl.classList.toggle('is-offline-ready',ready);
    rowEl.classList.toggle('is-online-only',!ready);
  });
  $$('[data-toggle-offline]').forEach(btn=>{
    const tid=btn.dataset.toggleOffline;
    if(!tid)return;
    const saved=offlineTrackIds.has(tid);
    const busy=offlineBusyIds.has(tid);
    btn.classList.toggle('is-downloaded',saved);
    btn.classList.toggle('is-downloading',busy);
    btn.innerHTML=offlineCircleIconSvg(saved);
    btn.title=busy?'Скачивание…':saved?'Скачано офлайн · Нажми, чтобы удалить':'Скачать трек для офлайн';
    btn.setAttribute('aria-label',btn.title);
    btn.setAttribute('aria-pressed',String(saved));
  });
  syncCollectionOfflineBtn($('#downloadFavorites'),getVisibleFavoriteTracks());
  if($('#page-playlist')?.classList.contains('active')&&openPlaylistId){
    const pl=playlistById(openPlaylistId);
    const plTracks=(pl?.trackIds||[]).map(trackById).filter(t=>t&&!isTrackHidden(pl.id,t.id));
    syncCollectionOfflineBtn($('#detailDownload'),plTracks);
  }
  if($('#page-album')?.classList.contains('active')&&openAlbumTrackId){
    const at=trackById(openAlbumTrackId);
    if(at)syncCollectionOfflineBtn($('#albumDownload'),allReleaseTracks(at));
  }
  if($('#page-artist')?.classList.contains('active')&&openArtistName){
    const nm=openArtistName.toLowerCase();
    const aTracks=allTracks().filter(t=>String(t.artist||'').split(/,\s*/).some(a=>a.trim().toLowerCase()===nm));
    syncCollectionOfflineBtn($('#artistDownload'),aTracks);
  }
}
function openOfflineDb(){if(!('indexedDB'in window))return Promise.reject(new Error('Хранилище офлайн недоступно в этом браузере.'));if(!offlineDbPromise)offlineDbPromise=new Promise((resolve,reject)=>{const request=indexedDB.open('stevsmedia-offline-audio-v1',1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('tracks'))request.result.createObjectStore('tracks');};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error||new Error('Не удалось открыть офлайн-хранилище.'));});return offlineDbPromise;}
function offlineRequest(mode,run){return openOfflineDb().then(db=>new Promise((resolve,reject)=>{const tx=db.transaction('tracks',mode),request=run(tx.objectStore('tracks'));let result;request.onsuccess=()=>{result=request.result;};request.onerror=()=>reject(request.error||new Error('Операция с офлайн-хранилищем не удалась.'));tx.oncomplete=()=>resolve(result);tx.onerror=()=>reject(tx.error||new Error('Офлайн-хранилище недоступно.'));tx.onabort=()=>reject(tx.error||new Error('Операция с офлайн-хранилищем отменена.'));}));}
async function saveTrackOffline(track,silent=false){
  if(!track)return false;
  if(offlineTrackIds.has(track.id)){if(!silent)toast(`«${track.title}» уже скачан для офлайн-прослушивания.`);return true;}
  if(!isAppOnline()&&!track.isLocalUpload){if(!silent)toast('Для скачивания трека нужно подключение к интернету.');return false;}
  const source=track.objectUrl||track.src;
  if(!source){if(!silent)toast('У этого трека нет доступного аудиофайла.');return false;}
  offlineBusyIds.add(track.id);
  syncOfflineRowDom(track.id);
  try{
    if(!silent)toast(`Скачиваю «${track.title}» для офлайн…`);
    if(location.protocol==='file:'&&!track.objectUrl){
      await offlineRequest('readwrite',store=>store.put({localSource:new URL(source,document.baseURI).href,title:track.title,artist:track.artist||'',savedAt:Date.now()},track.id));
      offlineTrackIds.add(track.id);
      offlineBusyIds.delete(track.id);
      syncOfflineRowDom(track.id);
      syncAllOfflineButtons();
      if(!silent)toast(`«${track.title}» скачан и доступен без интернета.`);
      return true;
    }
    const response=await fetch(new URL(source,document.baseURI).href);
    if(!response.ok)throw new Error(`Файл недоступен (${response.status}).`);
    const blob=await response.blob();
    if(!blob.size)throw new Error('Получен пустой аудиофайл.');
    await offlineRequest('readwrite',store=>store.put({blob,title:track.title,artist:track.artist||'',savedAt:Date.now()},track.id));
    track.preOfflineObjectUrl=track.objectUrl||null;
    track.objectUrl=URL.createObjectURL(blob);
    track.offlineObjectUrl=true;
    offlineTrackIds.add(track.id);
    offlineBusyIds.delete(track.id);
    syncOfflineRowDom(track.id);
    syncAllOfflineButtons();
    if(!silent)toast(`«${track.title}» скачан и доступен без интернета.`);
    return true;
  }catch(error){
    offlineBusyIds.delete(track.id);
    syncOfflineRowDom(track.id);
    if(!silent)toast(`Не удалось скачать офлайн: ${error.message}`);
    return false;
  }
}
async function removeTrackOffline(track,silent=false){
  if(!track)return;
  try{
    await offlineRequest('readwrite',store=>store.delete(track.id));
    offlineTrackIds.delete(track.id);
    if(track.offlineObjectUrl){
      const cachedUrl=track.objectUrl;
      if(track.preOfflineObjectUrl){
        track.objectUrl=track.preOfflineObjectUrl;
        delete track.preOfflineObjectUrl;
        if(cachedUrl&&cachedUrl!==audio.currentSrc)URL.revokeObjectURL(cachedUrl);
      }else if(activeTrackId!==track.id){
        if(cachedUrl?.startsWith('blob:'))URL.revokeObjectURL(cachedUrl);
        track.objectUrl=null;
      }
      delete track.offlineObjectUrl;
    }
    syncOfflineRowDom(track.id);
    syncAllOfflineButtons();
    if(!silent)toast(`Офлайн-копия «${track.title}» удалена.`);
  }catch(error){
    if(!silent)toast(error.message);
  }
}
async function toggleTrackOffline(trackId){
  const t=trackById(trackId);
  if(!t||offlineBusyIds.has(trackId))return;
  if(offlineTrackIds.has(trackId))await removeTrackOffline(t);
  else await saveTrackOffline(t);
}
async function toggleCollectionOffline(tracks=[],buttonEl=null,progressEl=null){
  const list=Array.isArray(tracks)?tracks.filter(Boolean):[];
  if(!list.length){toast('Здесь пока нет треков для скачивания.');return;}
  const allSaved=list.every(t=>offlineTrackIds.has(t.id));
  if(allSaved){
    if(buttonEl)buttonEl.disabled=true;
    for(const t of list)await removeTrackOffline(t,true);
    if(buttonEl)buttonEl.disabled=false;
    syncAllOfflineButtons();
    toast(`Удалено из офлайн-доступа: ${trackCountLabel(list.length)}.`);
    return;
  }
  if(!isAppOnline()){
    toast('Для скачивания треков нужно подключение к интернету.');
    return;
  }
  const toDownload=list.filter(t=>!offlineTrackIds.has(t.id));
  if(buttonEl){buttonEl.disabled=true;buttonEl.classList.add('is-downloading');}
  if(progressEl){progressEl.hidden=false;progressEl.textContent=`Скачивание 0/${toDownload.length}…`;}
  let done=0,savedNow=0;
  for(const t of toDownload){
    if(!isAppOnline())break;
    if(await saveTrackOffline(t,true))savedNow++;
    done++;
    if(progressEl)progressEl.textContent=`Скачивание ${done}/${toDownload.length}…`;
  }
  if(buttonEl){buttonEl.disabled=false;buttonEl.classList.remove('is-downloading');}
  syncAllOfflineButtons();
  const totalReady=list.filter(t=>offlineTrackIds.has(t.id)).length;
  if(progressEl){
    progressEl.textContent=`Офлайн: ${totalReady}/${list.length}`;
    setTimeout(()=>{progressEl.hidden=true;},2600);
  }
  toast(totalReady===list.length?`Скачано для офлайн: ${trackCountLabel(totalReady)}.`:`Скачано офлайн ${totalReady} из ${list.length}.`);
}
async function restoreOfflineTracks(){
  try{
    const db=await openOfflineDb();
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('tracks','readonly'),request=tx.objectStore('tracks').openCursor();
      request.onsuccess=()=>{
        const cursor=request.result;
        if(!cursor){resolve();return;}
        const track=trackById(cursor.key),record=cursor.value;
        if(track&&record?.blob){
          if(track.objectUrl?.startsWith('blob:'))URL.revokeObjectURL(track.objectUrl);
          track.objectUrl=URL.createObjectURL(record.blob);
          track.offlineObjectUrl=true;
          offlineTrackIds.add(track.id);
        }else if(track&&record?.localSource){
          offlineTrackIds.add(track.id);
        }
        cursor.continue();
      };
      request.onerror=()=>reject(request.error);
    });
    syncAllOfflineButtons();
  }catch{}
}
window.addEventListener('offline',()=>{
  syncAllOfflineButtons();
  const active=activeTrackId?trackById(activeTrackId):null;
  if(active&&!audio.paused&&!isTrackAvailableOffline(active)){
    audio.pause();
    toast(`Нет интернета — «${active.title}» не скачан для офлайн-прослушивания.`);
  }else if(active&&!audio.paused&&isTrackAvailableOffline(active)){
    toast(`Офлайн-режим: «${active.title}» скачан и продолжает играть.`);
  }else{
    toast('Офлайн-режим: доступны только скачанные треки.');
  }
});
window.addEventListener('online',()=>{
  syncAllOfflineButtons();
  toast('Интернет подключён — вся музыка снова доступна.');
});
document.addEventListener('click',event=>{
  const offBtn=event.target?.closest?.('[data-toggle-offline]');
  if(!offBtn)return;
  event.preventDefault();
  event.stopPropagation();
  void toggleTrackOffline(offBtn.dataset.toggleOffline);
});
function allTracks(){return [...uploadedTracksList,...importedTracks,...state.tracks]}
const weeklyDiscoveriesId='weekly-discoveries',weeklyDiscoveriesCover='./assets/weekly-discoveries-cover.jpg',weeklySavedKey='stevsmedia-weekly-saved-v1',releaseRadarId='release-radar',releaseRadarCover='./assets/release-radar-cover.jpg',releaseRadarBanner='./assets/release-radar-banner.jpg',radarSavedKey='stevsmedia-radar-saved-v1',hiddenTracksKey='stevsmedia-hidden-playlist-tracks-v1',followedArtistsKey='stevsmedia-followed-artists-v1',pinnedLibraryKey='stevsmedia-pinned-library-v1';
function safeStoredArray(key){try{const value=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(value)?value:[];}catch{return [];}}
function followedArtists(){return new Set(safeStoredArray(followedArtistsKey));}
function getPinnedLibraryKeys(){return new Set(safeStoredArray(pinnedLibraryKey));}
function isLibraryItemPinned(pinKey){return Boolean(pinKey&&getPinnedLibraryKeys().has(pinKey));}
function unpinLibraryItem(pinKey){if(!pinKey)return;const set=getPinnedLibraryKeys();if(!set.delete(pinKey))return;localStorage.setItem(pinnedLibraryKey,JSON.stringify([...set]));scheduleCloudSave();}
function toggleLibraryItemPin(pinKey,label='Элемент'){if(!pinKey)return;const set=getPinnedLibraryKeys(),wasPinned=set.has(pinKey);if(wasPinned)set.delete(pinKey);else set.add(pinKey);localStorage.setItem(pinnedLibraryKey,JSON.stringify([...set]));scheduleCloudSave();renderPlaylistNav();toast(wasPinned?`«${label}» откреплён`:`«${label}» закреплён в медиатеке`);}
function isPlaylistInLibrary(id){if(!id)return false;if(id===weeklyDiscoveriesId)return isWeeklySaved();if(id===releaseRadarId)return isRadarSaved();if(id===telegramDownloadsId)return isTelegramSaved();if(typeof id==='string'&&id.startsWith('station:'))return isStationSaved(id);return state.playlists.some(p=>p.id===id);}
function togglePlaylistInLibrary(playlist){if(!playlist)return;if(playlist.id===weeklyDiscoveriesId){toggleWeeklySaved();return;}if(playlist.id===releaseRadarId){toggleRadarSaved();return;}if(playlist.id===telegramDownloadsId){toggleTelegramSaved();return;}if(typeof playlist.id==='string'&&playlist.id.startsWith('station:')){toggleStationSaved(playlist);return;}const exists=state.playlists.some(p=>p.id===playlist.id),isFolder=playlist.kind==='folder';if(exists){openPlaylistSnapshot={...playlist,trackIds:[...(playlist.trackIds||[])],trackAddedAt:{...(playlist.trackAddedAt||{})}};state.playlists=state.playlists.filter(p=>p.id!==playlist.id);markSyncDeleted('playlists',playlist.id);unpinLibraryItem(`playlist:${playlist.id}`);save();renderPlaylistNav();renderQuickAccess();renderHomeRails();if($('#page-playlist').classList.contains('active'))renderPlaylistDetail();try{const apiUrl=getTelegramBotApiUrl();const linked=JSON.parse(localStorage.getItem('stevsmedia-linked-tg-v1')||'null');if(apiUrl&&linked?.id&&!isFolder){fetch(`${apiUrl}/api/playlists`,{method:'DELETE',headers:{'Content-Type':'application/json'},body:JSON.stringify({tgId:linked.id,playlistId:playlist.id})}).catch(()=>{});}}catch{}toast(isFolder?`Папка «${playlist.name}» удалена из медиатеки`:`Плейлист «${playlist.name}» удалён из медиатеки`);}else{const restored={id:playlist.id,kind:playlist.kind||'playlist',name:playlist.name,subtitle:playlist.subtitle,art:playlist.art,trackIds:[...(playlist.trackIds||[])],trackAddedAt:{...(playlist.trackAddedAt||{})}};clearSyncDeleted('playlists',playlist.id);state.playlists.push(restored);if(openPlaylistSnapshot?.id===playlist.id)openPlaylistSnapshot=null;save();renderPlaylistNav();renderQuickAccess();renderHomeRails();if($('#page-playlist').classList.contains('active'))renderPlaylistDetail();toast(isFolder?`Папка «${playlist.name}» добавлена в медиатеку`:`Плейлист «${playlist.name}» добавлен в медиатеку`);}}
function getHiddenTracks(){try{const value=JSON.parse(localStorage.getItem(hiddenTracksKey)||'{}');return value&&typeof value==='object'?value:{};}catch{return {};}}
function isTrackHidden(playlistId,trackId){return Boolean(getHiddenTracks()[playlistId]?.includes(trackId));}
function formatTotalDuration(tracks){const totalSec=tracks.reduce((sum,t)=>sum+(Number(t?.duration)||0),0),totalMin=Math.max(1,Math.round(totalSec/60)),hrs=Math.floor(totalMin/60),mins=totalMin%60;return hrs>0?`${hrs} ч. ${mins} мин.`:`${mins} мин.`;}
const weeklyStatePrefix='stevsmedia-weekly-state-v2::';
function getLocalWeeklyClock(now=new Date()){
  const y=now.getFullYear(),m=now.getMonth(),d=now.getDate(),h=now.getHours(),min=now.getMinutes();
  // Monday = 1 in JS getDay() (Sun=0..Sat=6). Days elapsed since local Monday 00:00:
  const daysSinceMonday=(now.getDay()+6)%7;
  const mon=new Date(y,m,d-daysSinceMonday);
  const weekKey=`${mon.getFullYear()}-${String(mon.getMonth()+1).padStart(2,'0')}-${String(mon.getDate()).padStart(2,'0')}`;
  const totalMinutesInWeek=7*24*60;
  const elapsedMinutes=daysSinceMonday*24*60+h*60+min;
  const remMinutes=Math.max(1,totalMinutesInWeek-elapsedMinutes);
  const remDays=Math.floor(remMinutes/(24*60));
  const remHours=Math.floor((remMinutes%(24*60))/60);
  const remMins=remMinutes%60;
  const countdown=remDays>0?`${remDays} дн. ${remHours} ч.`:remHours>0?`${remHours} ч. ${remMins} мин.`:`${remMins} мин.`;
  return {weekKey,countdown,label:`Обновление: каждый пн в 00:00 · через ${countdown}`};
}
const getUsWeeklyClock=getLocalWeeklyClock;
function getWeeklyUserKey(){
  const prof=window.stevsAccountApi?.getProfile?.();
  const raw=cloudUser?.id||cloudUser?.email||prof?.id||prof?.email||'guest';
  return String(raw).trim().toLowerCase()||'guest';
}
function loadWeeklyUserState(userKey=getWeeklyUserKey()){
  try{
    const raw=JSON.parse(localStorage.getItem(weeklyStatePrefix+userKey)||'null');
    if(raw&&typeof raw==='object'){
      return {
        weekKey:typeof raw.weekKey==='string'?raw.weekKey:'',
        trackIds:Array.isArray(raw.trackIds)?raw.trackIds:[],
        seenTrackIds:Array.isArray(raw.seenTrackIds)?raw.seenTrackIds:[],
        seenKeys:Array.isArray(raw.seenKeys)?raw.seenKeys:[],
        globalSynced:Boolean(raw.globalSynced),
        seedSig:typeof raw.seedSig==='string'?raw.seedSig:'',
        generatedAt:Number(raw.generatedAt)||0
      };
    }
  }catch{}
  return {weekKey:'',trackIds:[],seenTrackIds:[],seenKeys:[],globalSynced:false,seedSig:'',generatedAt:0};
}
function saveWeeklyUserState(userKey,data){
  try{localStorage.setItem(weeklyStatePrefix+userKey,JSON.stringify(data));}catch{}
}
function recNormTrackKey(t){
  if(!t)return '';
  const a=String(t.artist||'').split(/,\s*/)[0].toLowerCase().replace(/[^a-zа-яё0-9]+/gi,'').trim();
  const title=String(t.title||'').replace(/\s*[\[(][^\])]+[\])]/g,'').toLowerCase().replace(/[^a-zа-яё0-9]+/gi,'').trim();
  return a&&title?`${a}::${title}`:'';
}
function getUserTopTasteArtists(limit=8){
  const taste=collectUserTasteProfile();
  return [...taste.artistWeights.entries()]
    .sort((a,b)=>b[1]-a[1])
    .map(([name])=>name)
    .filter(Boolean)
    .slice(0,limit);
}
let _globalRecSyncPromise=null;
async function syncGlobalRecommendations(force=false){
  if(_globalRecSyncPromise&&!force)return _globalRecSyncPromise;
  const run=(async()=>{
    const apiBase=await resolveGlobalMusicApiBase();
    if(!apiBase)return false;
    const userKey=getWeeklyUserKey();
    const taste=collectUserTasteProfile();
    const seedArtists=getUserTopTasteArtists(8);
    const seedSig=seedArtists.slice(0,4).join('|');
    const weeklyClock=getUsWeeklyClock();
    const radarClock=getRadarWeeklyClock();
    const wSaved=loadWeeklyUserState(userKey);
    const rSaved=loadRadarUserState(userKey);
    let updated=false;

    // 1. Sync Weekly Discoveries (30 unique global taste-adaptive tracks, Monday 00:00, ZERO repeats!)
    const wActiveValid=wSaved.weekKey===weeklyClock.weekKey
      ?(wSaved.trackIds||[]).map(trackById).filter(Boolean)
      :[];
    const wHasGlobal=wSaved.globalSynced&&wActiveValid.filter(t=>t.isGlobal).length>=15;
    const wNeedSync=force||wSaved.weekKey!==weeklyClock.weekKey||!wHasGlobal||(wSaved.seedSig===''&&seedSig!==''&&wActiveValid.length<30);
    let currentWeeklyTracks=wActiveValid;
    if(wNeedSync){
      try{
        const excludeIds=[...new Set([...(wSaved.seenTrackIds||[]),...taste.excluded])].slice(-4000);
        const excludeKeys=[...new Set([...(wSaved.seenKeys||[]),...(wSaved.seenTrackIds||[]).map(id=>recNormTrackKey(trackById(id))).filter(Boolean)])].slice(-4000);
        const res=await fetch(`${apiBase}/api/music/recommendations`,{
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({mode:'weekly',seedArtists,excludeIds,excludeKeys,limit:30})
        });
        if(res.ok){
          const d=await res.json().catch(()=>null);
          if(d?.ok&&Array.isArray(d.tracks)&&d.tracks.length){
            const regs=d.tracks.map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
            persistGlobalRecTracks(regs);
            const ids=regs.map(t=>t.id);
            const newKeys=regs.map(recNormTrackKey).filter(Boolean);
            const mergedSeenIds=[...new Set([...(wSaved.seenTrackIds||[]),...ids])].slice(-5000);
            const mergedSeenKeys=[...new Set([...(wSaved.seenKeys||[]),...newKeys])].slice(-5000);
            saveWeeklyUserState(userKey,{
              weekKey:weeklyClock.weekKey,
              trackIds:ids,
              seenTrackIds:mergedSeenIds,
              seenKeys:mergedSeenKeys,
              globalSynced:true,
              seedSig,
              generatedAt:Date.now()
            });
            currentWeeklyTracks=regs;
            updated=true;
          }
        }
      }catch{}
    }

    // 2. Sync Release Radar (20 unique global new-release tracks, Wednesday 00:00, ZERO overlap with Weekly or prior weeks!)
    const rActiveValid=rSaved.weekKey===radarClock.weekKey
      ?(rSaved.trackIds||[]).map(trackById).filter(Boolean)
      :[];
    const rHasGlobal=rSaved.globalSynced&&rActiveValid.filter(t=>t.isGlobal).length>=10;
    const rNeedSync=force||rSaved.weekKey!==radarClock.weekKey||!rHasGlobal||(rSaved.seedSig===''&&seedSig!==''&&rActiveValid.length<20);
    if(rNeedSync){
      try{
        const weeklyActiveIds=currentWeeklyTracks.map(t=>t.id);
        const weeklyActiveKeys=currentWeeklyTracks.map(recNormTrackKey).filter(Boolean);
        const excludeIds=[...new Set([...(rSaved.seenTrackIds||[]),...weeklyActiveIds,...taste.excluded])].slice(-4000);
        const excludeKeys=[...new Set([...(rSaved.seenKeys||[]),...weeklyActiveKeys,...(rSaved.seenTrackIds||[]).map(id=>recNormTrackKey(trackById(id))).filter(Boolean)])].slice(-4000);
        const res=await fetch(`${apiBase}/api/music/recommendations`,{
          method:'POST',
          headers:{'Content-Type':'application/json'},
          body:JSON.stringify({mode:'radar',seedArtists,excludeIds,excludeKeys,limit:20})
        });
        if(res.ok){
          const d=await res.json().catch(()=>null);
          if(d?.ok&&Array.isArray(d.tracks)&&d.tracks.length){
            const regs=d.tracks.map(t=>registerGlobalTrack(t,apiBase)).filter(Boolean);
            persistGlobalRecTracks(regs);
            const ids=regs.map(t=>t.id);
            const newKeys=regs.map(recNormTrackKey).filter(Boolean);
            const mergedSeenIds=[...new Set([...(rSaved.seenTrackIds||[]),...ids])].slice(-5000);
            const mergedSeenKeys=[...new Set([...(rSaved.seenKeys||[]),...newKeys])].slice(-5000);
            saveRadarUserState(userKey,{
              weekKey:radarClock.weekKey,
              trackIds:ids,
              seenTrackIds:mergedSeenIds,
              seenKeys:mergedSeenKeys,
              globalSynced:true,
              seedSig,
              generatedAt:Date.now()
            });
            updated=true;
          }
        }
      }catch{}
    }

    if(updated){
      renderQuick();
      renderQuickAccess();
      renderPlaylistNav();
      renderWeeklyDiscoveriesCard();
      if($('#page-playlist')?.classList.contains('active')&&(openPlaylistId===weeklyDiscoveriesId||openPlaylistId===releaseRadarId)){
        renderPlaylistDetail();
      }
    }
    return updated;
  })();
  _globalRecSyncPromise=run;
  try{return await run;}finally{if(_globalRecSyncPromise===run)_globalRecSyncPromise=null;}
}
window.stevsSyncGlobalRecommendations=syncGlobalRecommendations;
function weeklySeedHash(str){
  let h=2166136261>>>0;
  for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)>>>0;}
  return (h>>>0)/4294967295;
}
function collectUserTasteProfile(){
  const recentIds=safeStoredArray('stevsmedia-recently-played-v1');
  const favIds=Array.isArray(state.favorites)?state.favorites:[];
  const followed=followedArtists();
  const plTrackIds=(state.playlists||[]).flatMap(p=>Array.isArray(p.trackIds)?p.trackIds:[]);
  const searchHist=safeStoredArray('stevsmedia-search-history-v1');
  const excluded=new Set(safeStoredArray('stevsmedia-excluded-tracks-v1'));
  const artistWeights=new Map(),styleWeights=new Map(),albumWeights=new Map(),years=[];
  const bump=(map,key,w)=>{const k=String(key||'').trim().toLowerCase();if(k)map.set(k,(map.get(k)||0)+w);};
  const ingestTrack=(t,w)=>{
    if(!t||excluded.has(t.id))return;
    String(t.artist||'').split(/,\s*/).forEach(a=>bump(artistWeights,a,w));
    if(t.style)String(t.style).split(/[;,/|]/).forEach(s=>bump(styleWeights,s,w*0.65));
    if(t.album||t.releaseTitle)bump(albumWeights,t.releaseTitle||t.album,w*0.45);
    if(Number(t.year)>1990)years.push(Number(t.year));
  };
  followed.forEach(a=>bump(artistWeights,a,7));
  favIds.forEach(id=>ingestTrack(trackById(id),4.5));
  plTrackIds.forEach(id=>ingestTrack(trackById(id),3.2));
  recentIds.forEach((id,idx)=>ingestTrack(trackById(id),Math.max(1.2,3.6-idx*0.12)));
  searchHist.forEach(item=>{
    if((item?.type==='artist'||item?.type==='global-artist')&&(item.title||item.id)){
      const nm=item.title||String(item.id||'').split('::')[1]||item.id;
      bump(artistWeights,nm,4.2);
    }else if(item?.type==='track'&&item.id){
      ingestTrack(trackById(item.id),2.2);
    }
  });
  const tasteSig=getStoredTasteSignals();
  Object.entries(tasteSig.artists||{}).forEach(([name,w])=>bump(artistWeights,name,Math.min(18,Number(w)||2)));
  (getTelegramDownloads()||[]).slice(0,25).forEach(d=>{
    if(d?.artist)String(d.artist).split(/,\s*/).forEach(a=>bump(artistWeights,a,3.0));
  });
  let importedTaste=null;
  try{importedTaste=JSON.parse(localStorage.getItem('stevsmedia-imported-taste-v1')||'null');}catch{}
  if(importedTaste){
    (importedTaste.artists||[]).forEach(a=>bump(artistWeights,a,6.5));
    (importedTaste.genres||[]).forEach(g=>bump(styleWeights,g,4.0));
  }
  const avgYear=years.length?years.reduce((s,y)=>s+y,0)/years.length:0;
  const hasInterests=favIds.length>0||recentIds.length>0||followed.size>0||plTrackIds.length>0||searchHist.length>0||Object.keys(tasteSig.artists||{}).length>0||(tasteSig.queries||[]).length>0||Boolean(importedTaste?.artists?.length);
  return {hasInterests,artistWeights,styleWeights,albumWeights,avgYear,favSet:new Set(favIds),recentTopSet:new Set(recentIds.slice(0,6)),excluded};
}
let lastKnownWeeklyKey=getUsWeeklyClock().weekKey;
function getWeeklyDiscoveryData(){
  const clock=getUsWeeklyClock();
  lastKnownWeeklyKey=clock.weekKey;
  const userKey=getWeeklyUserKey();
  const saved=loadWeeklyUserState(userKey);
  const taste=collectUserTasteProfile();
  const catalog=allTracks();
  const catalogIds=new Set(catalog.map(t=>t.id));
  const validSeen=(saved.seenTrackIds||[]).filter(id=>catalogIds.has(id));

  const targetSize=30;
  const priorSeenSet=new Set(validSeen);
  const scoreCandidates=list=>list.map(t=>{
    let score=weeklySeedHash(`${userKey}::${clock.weekKey}::${t.id}`)*3.2;
    const artists=String(t.artist||'').split(/,\s*/).map(a=>a.trim().toLowerCase());
    for(const a of artists)score+=taste.artistWeights.get(a)||0;
    if(t.style)String(t.style).split(/[;,/|]/).forEach(s=>{score+=taste.styleWeights.get(s.trim().toLowerCase())||0;});
    score+=taste.albumWeights.get(String(t.releaseTitle||t.album||'').trim().toLowerCase())||0;
    if(taste.avgYear&&Number(t.year)>1990&&Math.abs(Number(t.year)-taste.avgYear)<=3)score+=1.8;
    // Prefer fresh discoveries the user hasn't already liked or just played
    if(!taste.favSet.has(t.id))score+=2.4;
    if(!taste.recentTopSet.has(t.id))score+=1.8;
    return {track:t,score};
  }).sort((a,b)=>b.score-a.score);

  // If this week's playlist is already locked in for the current local week, keep it stable (supports BOTH Global & local tracks!)
  if(saved.weekKey===clock.weekKey&&saved.trackIds.length>0){
    let activeTracks=saved.trackIds
      .filter(id=>!taste.excluded.has(id))
      .map(trackById)
      .filter(Boolean);
    if(activeTracks.length>0){
      let finalSeen=saved.seenTrackIds?.length?saved.seenTrackIds:validSeen;
      if(!saved.globalSynced&&activeTracks.length<targetSize){
        const activeIdSet=new Set(activeTracks.map(t=>t.id));
        const extraCandidates=catalog.filter(t=>!priorSeenSet.has(t.id)&&!activeIdSet.has(t.id)&&!taste.excluded.has(t.id));
        if(extraCandidates.length>0){
          const extras=scoreCandidates(extraCandidates).slice(0,Math.min(targetSize-activeTracks.length,extraCandidates.length)).map(x=>x.track);
          activeTracks=[...activeTracks,...extras];
          const updatedIds=activeTracks.map(t=>t.id);
          finalSeen=[...new Set([...finalSeen,...updatedIds])];
          saveWeeklyUserState(userKey,{
            ...saved,
            weekKey:clock.weekKey,
            trackIds:updatedIds,
            seenTrackIds:finalSeen,
            generatedAt:saved.generatedAt||Date.now()
          });
        }
      }
      return {
        weekKey:clock.weekKey,
        clock,
        tracks:activeTracks,
        needsInterests:false,
        exhausted:false,
        seenCount:finalSeen.length
      };
    }
  }

  // Brand-new user with zero recorded musical interests yet: wait until they listen, like, follow, search, or add to a playlist
  if(!taste.hasInterests){
    if(saved.weekKey!==clock.weekKey){
      saveWeeklyUserState(userKey,{weekKey:clock.weekKey,trackIds:[],seenTrackIds:validSeen,generatedAt:Date.now()});
    }
    return {
      weekKey:clock.weekKey,
      clock,
      tracks:[],
      needsInterests:true,
      exhausted:false,
      seenCount:validSeen.length
    };
  }

  // Strict zero-repeat rule: exclude EVERY track ever placed in any prior week for this user
  const candidates=catalog.filter(t=>!priorSeenSet.has(t.id)&&!taste.excluded.has(t.id));
  if(!candidates.length){
    saveWeeklyUserState(userKey,{weekKey:clock.weekKey,trackIds:[],seenTrackIds:validSeen,generatedAt:Date.now()});
    return {
      weekKey:clock.weekKey,
      clock,
      tracks:[],
      needsInterests:false,
      exhausted:true,
      seenCount:validSeen.length
    };
  }

  const scored=scoreCandidates(candidates);
  const picked=scored.slice(0,Math.min(targetSize,scored.length)).map(x=>x.track);
  const pickedIds=picked.map(t=>t.id);
  const updatedSeen=[...new Set([...validSeen,...pickedIds])];
  saveWeeklyUserState(userKey,{
    weekKey:clock.weekKey,
    trackIds:pickedIds,
    seenTrackIds:updatedSeen,
    generatedAt:Date.now()
  });
  return {
    weekKey:clock.weekKey,
    clock,
    tracks:picked,
    needsInterests:false,
    exhausted:false,
    seenCount:updatedSeen.length
  };
}
function getWeeklyDiscoveryTracks(){return getWeeklyDiscoveryData().tracks;}
function buildWeeklyDiscoveriesPlaylist(){
  const data=getWeeklyDiscoveryData();
  const tracks=data.tracks;
  const dur=tracks.length?formatTotalDuration(tracks):'0 мин.';
  const subtitle=data.needsInterests
    ? 'Выбери интерес — и мы соберём подборку'
    : data.exhausted
      ? 'Все треки каталога открыты · ждём новинки'
      : `Плейлист · ${trackCountLabel(tracks.length)}`;
  return {
    id:weeklyDiscoveriesId,
    name:'Открытия недели',
    subtitle,
    description:'Твоя еженедельная подборка свежей музыки и неожиданных открытий специально для тебя. Обновляется каждый понедельник.',
    durationLabel:dur,
    resetLabel:'',
    needsInterests:data.needsInterests,
    exhausted:data.exhausted,
    seenCount:data.seenCount,
    cover:weeklyDiscoveriesCover,
    art:3,
    trackIds:tracks.map(t=>t.id),
    synthetic:true
  };
}
const radarStatePrefix='stevsmedia-radar-state-v1::';
function getRadarWeeklyClock(now=new Date()){
  const y=now.getFullYear(),m=now.getMonth(),d=now.getDate(),h=now.getHours(),min=now.getMinutes();
  // Wednesday = 3 in JS getDay() (Sun=0..Sat=6). Days elapsed since Wednesday 00:00:
  const daysSinceWed=(now.getDay()+4)%7;
  const wed=new Date(y,m,d-daysSinceWed);
  const weekKey=`${wed.getFullYear()}-${String(wed.getMonth()+1).padStart(2,'0')}-${String(wed.getDate()).padStart(2,'0')}`;
  const totalMinutesInWeek=7*24*60;
  const elapsedMinutes=daysSinceWed*24*60+h*60+min;
  const remMinutes=Math.max(1,totalMinutesInWeek-elapsedMinutes);
  const remDays=Math.floor(remMinutes/(24*60));
  const remHours=Math.floor((remMinutes%(24*60))/60);
  const remMins=remMinutes%60;
  const countdown=remDays>0?`${remDays} дн. ${remHours} ч.`:remHours>0?`${remHours} ч. ${remMins} мин.`:`${remMins} мин.`;
  return {weekKey,countdown,label:`Обновление: каждую ср в 00:00 · через ${countdown}`};
}
function loadRadarUserState(userKey=getWeeklyUserKey()){
  try{
    const raw=JSON.parse(localStorage.getItem(radarStatePrefix+userKey)||'null');
    if(raw&&typeof raw==='object'){
      return {
        weekKey:typeof raw.weekKey==='string'?raw.weekKey:'',
        trackIds:Array.isArray(raw.trackIds)?raw.trackIds:[],
        seenTrackIds:Array.isArray(raw.seenTrackIds)?raw.seenTrackIds:[],
        seenKeys:Array.isArray(raw.seenKeys)?raw.seenKeys:[],
        globalSynced:Boolean(raw.globalSynced),
        seedSig:typeof raw.seedSig==='string'?raw.seedSig:'',
        generatedAt:Number(raw.generatedAt)||0
      };
    }
  }catch{}
  return {weekKey:'',trackIds:[],seenTrackIds:[],seenKeys:[],globalSynced:false,seedSig:'',generatedAt:0};
}
function saveRadarUserState(userKey,data){
  try{localStorage.setItem(radarStatePrefix+userKey,JSON.stringify(data));}catch{}
}
let lastKnownRadarKey=getRadarWeeklyClock().weekKey;
function getReleaseRadarData(){
  const clock=getRadarWeeklyClock();
  lastKnownRadarKey=clock.weekKey;
  const userKey=getWeeklyUserKey();
  const saved=loadRadarUserState(userKey);
  const taste=collectUserTasteProfile();
  const catalog=allTracks();
  const catalogIds=new Set(catalog.map(t=>t.id));
  const validSeen=(saved.seenTrackIds||[]).filter(id=>catalogIds.has(id));
  const targetSize=20;
  const priorSeenSet=new Set(validSeen);
  const weeklyActiveSet=new Set((loadWeeklyUserState(userKey).trackIds||[]));

  const scoreRadar=list=>list.map(t=>{
    let score=weeklySeedHash(`radar::${userKey}::${clock.weekKey}::${t.id}`)*3.4;
    const yr=Number(t.year)||2020;
    if(yr>=2026)score+=5.2;
    else if(yr>=2025)score+=3.6;
    else if(yr>=2023)score+=2.0;
    const artists=String(t.artist||'').split(/,\s*/).map(a=>a.trim().toLowerCase());
    for(const a of artists)score+=(taste.artistWeights.get(a)||0)*1.45;
    if(t.style)String(t.style).split(/[;,/|]/).forEach(s=>{score+=(taste.styleWeights.get(s.trim().toLowerCase())||0)*1.1;});
    if(!weeklyActiveSet.has(t.id))score+=2.2;
    if(!taste.favSet.has(t.id))score+=1.8;
    if(!taste.recentTopSet.has(t.id))score+=1.4;
    return {track:t,score};
  }).sort((a,b)=>b.score-a.score);

  if(saved.weekKey===clock.weekKey&&saved.trackIds.length>0){
    let activeTracks=saved.trackIds
      .filter(id=>!taste.excluded.has(id))
      .map(trackById)
      .filter(Boolean);
    if(activeTracks.length>0){
      let finalSeen=saved.seenTrackIds?.length?saved.seenTrackIds:validSeen;
      if(!saved.globalSynced&&activeTracks.length<targetSize){
        const activeIdSet=new Set(activeTracks.map(t=>t.id));
        const extraCandidates=catalog.filter(t=>!priorSeenSet.has(t.id)&&!activeIdSet.has(t.id)&&!taste.excluded.has(t.id));
        if(extraCandidates.length>0){
          const extras=scoreRadar(extraCandidates).slice(0,Math.min(targetSize-activeTracks.length,extraCandidates.length)).map(x=>x.track);
          activeTracks=[...activeTracks,...extras];
          const updatedIds=activeTracks.map(t=>t.id);
          finalSeen=[...new Set([...finalSeen,...updatedIds])];
          saveRadarUserState(userKey,{...saved,weekKey:clock.weekKey,trackIds:updatedIds,seenTrackIds:finalSeen,generatedAt:saved.generatedAt||Date.now()});
        }
      }
      return {weekKey:clock.weekKey,clock,tracks:activeTracks,exhausted:false,seenCount:finalSeen.length};
    }
  }

  // Strict zero-repeat rule: never repeat tracks from any prior week in Release Radar
  const candidates=catalog.filter(t=>!priorSeenSet.has(t.id)&&!taste.excluded.has(t.id));
  if(!candidates.length){
    saveRadarUserState(userKey,{weekKey:clock.weekKey,trackIds:[],seenTrackIds:validSeen,generatedAt:Date.now()});
    return {weekKey:clock.weekKey,clock,tracks:[],exhausted:true,seenCount:validSeen.length};
  }
  const picked=scoreRadar(candidates).slice(0,Math.min(targetSize,candidates.length)).map(x=>x.track);
  const pickedIds=picked.map(t=>t.id);
  const updatedSeen=[...new Set([...validSeen,...pickedIds])];
  saveRadarUserState(userKey,{weekKey:clock.weekKey,trackIds:pickedIds,seenTrackIds:updatedSeen,generatedAt:Date.now()});
  return {weekKey:clock.weekKey,clock,tracks:picked,exhausted:false,seenCount:updatedSeen.length};
}
function buildReleaseRadarPlaylist(){
  const data=getReleaseRadarData();
  const tracks=data.tracks;
  const dur=tracks.length?formatTotalDuration(tracks):'0 мин.';
  const subtitle=data.exhausted
    ? 'Все треки каталога уже были в Радаре · ждём новинки'
    : `Плейлист · ${trackCountLabel(tracks.length)}`;
  return {
    id:releaseRadarId,
    name:'Радар новинок',
    subtitle,
    description:'Свежая музыка от любимых исполнителей и новые треки специально для тебя. Обновляется каждую среду.',
    durationLabel:dur,
    resetLabel:'',
    exhausted:data.exhausted,
    seenCount:data.seenCount,
    cover:releaseRadarCover,
    banner:releaseRadarBanner,
    art:5,
    trackIds:tracks.map(t=>t.id),
    synthetic:true
  };
}
function buildCuratedMixPlaylist(id){
  const pool=allTracks();
  if(id==='curated:night'){
    const list=pool.filter(t=>(Number(t.year)||2020)>=2020);
    return {id,name:'Ночной драйв',subtitle:`${trackCountLabel(list.length)} · тёмная атмосфера и свежий звук`,description:'Подборка треков 2020–2026 для ночных поездок и плотного баса.',cover:list[0]?.cover||'./assets/artists/qmiir-avatar.jpg',art:2,trackIds:list.map(t=>t.id),synthetic:true,curated:true};
  }
  if(id==='curated:classic'){
    const list=pool.filter(t=>(Number(t.year)||2020)<=2018);
    return {id,name:'Классика 2014–2018',subtitle:`${trackCountLabel(list.length)} · золотая эра андеграунда`,description:'Культовые релизы и VHS-классика 2013–2018 годов.',cover:list[0]?.cover||'./assets/artists/bones-avatar.jpg',art:1,trackIds:list.map(t=>t.id),synthetic:true,curated:true};
  }
  if(id==='curated:collabs'){
    const list=pool.filter(t=>String(t.artist||'').includes(','));
    return {id,name:'Коллаборации',subtitle:`${trackCountLabel(list.length)} · совместные релизы и фиты`,description:'Все совместные треки и фиты исполнителей StevsMedia.',cover:list[0]?.cover||'./assets/artists/xavier-wulf-avatar.jpg',art:4,trackIds:list.map(t=>t.id),synthetic:true,curated:true};
  }
  if(id==='curated:top-year'){
    const year=new Date().getFullYear();
    const st=window.stevsGetYearRecapStats?.();
    const topTracks=(st?.topTracks||[]).map(x=>x.track).filter(Boolean);
    const list=topTracks.length?topTracks:[...state.favorites.map(trackById).filter(Boolean),...pool].slice(0,25);
    const unique=[...new Map(list.map(t=>[t.id,t])).values()];
    return {id,name:`Твой топ треков — ${year}`,subtitle:`${trackCountLabel(unique.length)} · главные треки года`,description:`Треки, которые чаще всего звучали у тебя в ${year} году.`,cover:unique[0]?.cover||releaseRadarCover,art:6,trackIds:unique.map(t=>t.id),synthetic:true,curated:true};
  }
  return null;
}
function isRadarSaved(){const raw=localStorage.getItem(radarSavedKey);return raw===null?true:raw==='true';}
function toggleRadarSaved(){const next=!isRadarSaved();localStorage.setItem(radarSavedKey,String(next));scheduleCloudSave();renderPlaylistNav();renderQuickAccess();renderQuick();if($('#page-playlist').classList.contains('active'))renderPlaylistDetail();toast(next?'«Радар новинок» добавлен в медиатеку':'«Радар новинок» удалён из медиатеки');}
setInterval(()=>{
  const nowKey=getUsWeeklyClock().weekKey;
  if(nowKey!==lastKnownWeeklyKey){
    lastKnownWeeklyKey=nowKey;
    void syncGlobalRecommendations(true);
    renderQuick();
    renderQuickAccess();
    renderPlaylistNav();
    renderWeeklyDiscoveriesCard();
    if($('#page-playlist')?.classList.contains('active')&&openPlaylistId===weeklyDiscoveriesId)renderPlaylistDetail();
    toast('Открытия недели обновились! Новые треки без повторов уже готовы.');
  }
  const nowRadarKey=getRadarWeeklyClock().weekKey;
  if(nowRadarKey!==lastKnownRadarKey){
    lastKnownRadarKey=nowRadarKey;
    void syncGlobalRecommendations(true);
    renderQuick();
    renderQuickAccess();
    renderPlaylistNav();
    if($('#page-playlist')?.classList.contains('active')&&openPlaylistId===releaseRadarId)renderPlaylistDetail();
    toast('Радар новинок обновился! 20 новых треков без повторов уже ждут.');
  }
},60000);
window.addEventListener('stevsmedia:auth-changed',()=>{
  renderHomeDynamicPills();
  renderHomeJumpBackGrid();
  renderQuick();
  renderQuickAccess();
  renderPlaylistNav();
  renderWeeklyDiscoveriesCard();
  if($('#page-playlist')?.classList.contains('active')&&(openPlaylistId===weeklyDiscoveriesId||openPlaylistId===releaseRadarId))renderPlaylistDetail();
  void syncGlobalHomeFeed(true);
  void syncGlobalRecommendations(false);
  if(isTelegramAccountLinked())void pullLinkedTelegramDownloads();
});
function isWeeklySaved(){return localStorage.getItem(weeklySavedKey)==='true';}
function toggleWeeklySaved(){const next=!isWeeklySaved();localStorage.setItem(weeklySavedKey,String(next));scheduleCloudSave();renderPlaylistNav();renderQuickAccess();renderWeeklyDiscoveriesCard();if($('#page-playlist').classList.contains('active'))renderPlaylistDetail();toast(next?'«Открытия недели» добавлены в медиатеку':'«Открытия недели» удалены из медиатеки');}
function trackTags(track){const raw=[...(Array.isArray(track.tags)?track.tags:[]),track.genre,track.style].filter(Boolean).flatMap(value=>String(value).split(/[;,/|]/)).map(value=>value.trim()).filter(Boolean);const mapped=raw.map(value=>{const lower=value.toLocaleLowerCase('ru');if(/phonk|фонк/i.test(lower))return'Фонк';if(/funk|фанк/i.test(lower))return'Фанк';if(/trap|трэп/i.test(lower))return'Трэп';if(/rap|рэп|hip.?hop/i.test(lower))return'Хип-хоп';if(/electro|электро/i.test(lower))return'Электроника';if(/montagem/i.test(lower))return'Montagem';if(/night|ноч/i.test(lower))return'Ночной драйв';return value;});return[...new Set(mapped)].slice(0,4);}
function artistLinksHtml(value,className='artist-link'){const list=String(value||'Локальный файл').split(/,\s*/).map(s=>s.trim()).filter(Boolean);return (list.length?list:['Локальный файл']).map(name=>`<button type="button" class="${className}" data-artist-name="${esc(name)}">${esc(name)}</button>`).join('<span class="artist-separator">, </span>');}
function artistCardLinksHtml(value){const list=String(value||'Локальный файл').split(/,\s*/).map(s=>s.trim()).filter(Boolean);return (list.length?list:['Локальный файл']).map(name=>`<button type="button" class="artist-card-link" data-artist-name="${esc(name)}">${esc(name)}</button>`).join('<span class="artist-separator">, </span>');}
const artistListenersKey='stevsmedia-artist-listeners-v1';
function getStoredArtistListeners(){try{return JSON.parse(localStorage.getItem(artistListenersKey)||'{}');}catch{return {};}}
function artistMetric(name){let hash=0;for(const char of String(name||''))hash=(hash*31+char.charCodeAt(0))>>>0;return 15000+(hash%850000);}
function getLiveArtistListeners(name){const map=getStoredArtistListeners();const base=findArtistProfile(name)?.monthlyListeners||artistMetric(name);return base+(Number(map[name])||0);}
function incrementArtistListeners(artistString){const map=getStoredArtistListeners();String(artistString||'').split(/,\s*/).map(s=>s.trim()).filter(Boolean).forEach(name=>{map[name]=(Number(map[name])||0)+1;});localStorage.setItem(artistListenersKey,JSON.stringify(map));}
function pluralizeListeners(n){const abs=Math.abs(Number(n)||0)%100,last=abs%10;if(abs>10&&abs<20)return 'слушателей';if(last===1)return 'слушатель';if(last>=2&&last<=4)return 'слушателя';return 'слушателей';}
function formattedMetric(value){return new Intl.NumberFormat('ru-RU').format(value);}
function toggleFavoriteTrack(id){const track=trackById(id);if(!track)return;if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({track,action:'favorite'}))return;if(track.isGlobal)persistGlobalTrack(track);const wasSaved=state.favorites.includes(id);state.favorites=wasSaved?state.favorites.filter(x=>x!==id):[...state.favorites,id];if(wasSaved)markSyncDeleted('favorites',id);else{clearSyncDeleted('favorites',id);recordTasteSignal({artist:track.artist,weight:4.5});}save();renderLibrary();renderPlaylistNav();renderQuickAccess();renderHomeRails();if($('#page-playlist').classList.contains('active'))renderPlaylistDetail();if($('#page-artist').classList.contains('active'))renderArtistPage();if(snippetSession)renderSnippetTrack(false);toast(wasSaved?`«${track.title}» удалён из любимых`:`«${track.title}» добавлен в любимые`);}
function setPlaylistTrackHidden(playlistId,trackId,hidden){const map=getHiddenTracks(),list=new Set(map[playlistId]||[]),wasCurrentSnippet=snippetSession?.playlistId===playlistId&&snippetSession.tracks?.[snippetIndex]===trackId;if(hidden)list.add(trackId);else list.delete(trackId);map[playlistId]=[...list];localStorage.setItem(hiddenTracksKey,JSON.stringify(map));scheduleCloudSave();if(queuePlaylistId===playlistId){queue=queue.filter(id=>!isTrackHidden(playlistId,id));if(activeTrackId===trackId&&hidden&&!snippetSession)skip(1);}if($('#page-playlist').classList.contains('active')&&openPlaylistId===playlistId)renderPlaylistDetail();if(hidden&&wasCurrentSnippet){const remaining=(playlistById(playlistId)?.trackIds||[]).map(trackById).filter(t=>t&&!isTrackHidden(playlistId,t.id));snippetIndex=Math.min(snippetIndex,Math.max(0,remaining.length-1));moveSnippet(0);}}
function toggleArtistFollow(name){if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({artist:name,action:'follow'}))return;const followed=followedArtists(),wasFollowing=followed.has(name);wasFollowing?followed.delete(name):followed.add(name);localStorage.setItem(followedArtistsKey,JSON.stringify([...followed]));if(wasFollowing)markSyncDeleted('artists',name);else{clearSyncDeleted('artists',name);recordTasteSignal({artist:name,weight:6.5});}scheduleCloudSave();renderPlaylistNav();renderQuick();renderQuickAccess();if($('#page-artist').classList.contains('active'))renderArtistPage();if($('#page-album').classList.contains('active'))renderAlbumDetail();if(snippetSession)renderSnippetTrack(false);toast(wasFollowing?'Удалено из медиатеки':'Добавлено в медиатеку');}
function rightsLabel(track){if(track.rightsType==='protected')return '© АВТОРСКИЕ ПРАВА';if(track.rightsType==='cc0')return 'CC0 · СВОБОДНАЯ';if(track.rightsType==='ccby')return 'CC BY · УКАЗАТЬ АВТОРА';return 'СТАТУС ПРАВ НЕ УКАЗАН';}
function rightsClass(track){return track.rightsType==='protected'?'protected':track.rightsType==='cc0'||track.rightsType==='ccby'?'free':'unknown';}
function rightsBadge(track){return `<button class="rights-badge ${rightsClass(track)}" data-rights-track="${track.id}">${rightsLabel(track)}</button>`;}
function renderPlaylistNav(){
 const nav=$('#playlistNav');if(!nav)return;
 const controlsBar=$('.library-controls-bar');
 const welcomeEl=$('#libraryWelcome');
 const guestFooterEl=$('#sidebarGuestFooter');
 const authed=isUserAuthedForViews();
 if(!authed){
  if(controlsBar)controlsBar.hidden=true;
  nav.innerHTML='';
  if(welcomeEl)welcomeEl.hidden=false;
  if(guestFooterEl)guestFooterEl.hidden=false;
  return;
 }
 if(guestFooterEl)guestFooterEl.hidden=true;
 const savedRelIds=getSavedReleases();
 const isExpandedGrid=document.body.classList.contains('sidebar-expanded');
 const artistItems=[...followedArtists()].map(name=>{const prof=findArtistProfile(name);const track=allTracks().find(t=>String(t.artist||'').split(/,\s*/).includes(name));return {type:'artist',pinKey:`artist:${name}`,name,subtitle:'Исполнитель',track:prof?.avatar?{...(track||{}),cover:prof.avatar}:track};});
 const relItems=savedRelIds.map(trackById).filter(Boolean).map(t=>({type:'release',pinKey:`release:${t.id}`,name:t.releaseTitle||t.album||t.title,subtitle:`Релиз · ${t.artist||'StevsMedia'}`,track:t}));
 const plItems=[...state.playlists].reverse().map(p=>({type:p.kind==='folder'?'folder':'playlist',pinKey:`playlist:${p.id}`,name:p.name,subtitle:p.kind==='folder'?`Папка · ${trackCountLabel((p.trackIds||[]).length)}`:`Плейлист · ${trackCountLabel((p.trackIds||[]).length)}`,playlist:p,track:(p.trackIds||[]).map(trackById).find(Boolean)}));
 const validFavorites=state.favorites.map(trackById).filter(Boolean);
 const favItems=validFavorites.length?[{type:'favorite',pinKey:'favorite',name:'Любимые треки',subtitle:`Плейлист · ${trackCountLabel(validFavorites.length)}`,track:{cover:'./assets/favorites-cover.jpg'}}]:[];
 const uploadedItem=uploadedTracksList.length?[{type:'uploaded',pinKey:`playlist:${uploadedTracksId}`,name:'Загруженные треки',subtitle:`Файлы · ${trackCountLabel(uploadedTracksList.length)}`,playlist:buildUploadedTracksPlaylist(),track:uploadedTracksList[0]||null}]:[];
 const weeklyPl=isWeeklySaved()?buildWeeklyDiscoveriesPlaylist():null;
 const weeklyItem=weeklyPl?[{type:'playlist',pinKey:`playlist:${weeklyDiscoveriesId}`,name:'Открытия недели',subtitle:`Плейлист · ${trackCountLabel(weeklyPl.trackIds.length)}`,playlist:weeklyPl,track:{cover:weeklyDiscoveriesCover}}]:[];
 const radarPl=isRadarSaved()?buildReleaseRadarPlaylist():null;
 const radarItem=radarPl?[{type:'playlist',pinKey:`playlist:${releaseRadarId}`,name:'Радар новинок',subtitle:`Плейлист · ${trackCountLabel(radarPl.trackIds.length)}`,playlist:radarPl,track:{cover:releaseRadarCover}}]:[];
 const tgPl=isTelegramAccountLinked()&&isTelegramSaved()&&getTelegramDownloads().length?buildTelegramDownloadsPlaylist():null;
 const tgItem=tgPl?[{type:'playlist',pinKey:`playlist:${telegramDownloadsId}`,name:'Плейлист Telegram',subtitle:`Telegram · ${trackCountLabel(tgPl.trackIds.length)}`,playlist:tgPl,track:{cover:telegramPlaylistCover}}]:[];
 const stationItems=getSavedStationIds().map(sid=>buildVibeStationPlaylist(sid)).filter(Boolean).map(st=>({type:'playlist',pinKey:`playlist:${st.id}`,name:st.name,subtitle:`Станция · ${trackCountLabel(st.trackIds.length)}`,playlist:st,track:{cover:st.cover||''}}));
 const totalLibraryCount=favItems.length+uploadedItem.length+tgItem.length+weeklyItem.length+radarItem.length+stationItems.length+plItems.length+relItems.length+artistItems.length;
 if(controlsBar)controlsBar.hidden=totalLibraryCount===0;
 let items;
 if(libraryTab==='artists'){
  items=artistItems;
 }else if(libraryTab==='playlists'){
  items=[...favItems,...uploadedItem,...tgItem,...weeklyItem,...radarItem,...stationItems,...plItems];
 }else{
  items=[...favItems,...uploadedItem,...tgItem,...weeklyItem,...radarItem,...stationItems,...plItems,...relItems,...artistItems];
 }
 const query=libraryQuery.trim().toLocaleLowerCase('ru');if(query)items=items.filter(x=>`${x.name} ${x.subtitle||''} ${x.track?.artist||''}`.toLocaleLowerCase('ru').includes(query));
 if(librarySort==='alpha')items.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
 else if(librarySort==='creator')items.sort((a,b)=>(a.track?.artist||a.name).localeCompare(b.track?.artist||b.name,'ru'));
 else if(librarySort==='added')items.reverse();
 const pinnedSet=getPinnedLibraryKeys();
 items=[...items.filter(x=>pinnedSet.has(x.pinKey)),...items.filter(x=>!pinnedSet.has(x.pinKey))];
 nav.dataset.view=isExpandedGrid?'grid':libraryView;nav.dataset.tab=libraryTab;
 const showWelcome=!items.length&&!query&&libraryTab!=='artists';
 if(welcomeEl)welcomeEl.hidden=!showWelcome;
 const pinSvg='<svg class="library-pin-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3l5 5-2 2-2.2-.8-3.8 3.8.7 4.3-1.4 1.4-4-4-4.8 4.8-1-1 4.8-4.8-4-4 1.4-1.4 4.3.7L14.8 7 14 4.8z"></path></svg>';
 const emptyText=query?'Ничего не найдено':libraryTab==='artists'?'Подпишись на исполнителей, чтобы они появились здесь':'';
 nav.innerHTML=items.length?items.map(item=>{
  const isArtist=item.type==='artist',isFavorite=item.type==='favorite',isUploaded=item.type==='uploaded',isRelease=item.type==='release',isFolder=item.type==='folder',track=item.track;
  const hasArtistCover=isArtist&&Boolean(track?.cover);
  const coverClass=isFavorite?'playlist-thumb favorite-thumb fav-live-art':isUploaded?'playlist-thumb uploaded-thumb':hasArtistCover?'playlist-thumb artist-thumb has-artist-cover':isArtist?'playlist-thumb artist-thumb':isFolder?'playlist-thumb folder-thumb':'playlist-thumb';
  const artStyle=hasArtistCover?`--artist-thumb-img:url('${esc(track.cover)}')`:isFavorite?`background-image:url('./assets/favorites-cover.jpg');background-size:cover;background-position:center`:isUploaded?'':track?.cover?`background-image:url('${esc(track.cover)}');background-size:cover;background-position:center`:isFolder?'background:linear-gradient(145deg,#252831,#13151a)':`background:radial-gradient(circle at 70% 25%,#4b4f5a,#1b1d23)`;
  const glyph=isFavorite?'':isUploaded?'↑':isFolder?'📁':hasArtistCover?'':isArtist?(item.name.slice(0,1).toUpperCase()):track?.cover?'':'♫';
  const action=isFavorite?'data-side-action="favorite"':isArtist?`data-side-artist="${esc(item.name)}"`:isRelease?`data-side-release="${esc(track.id)}"`:`data-pl="${item.playlist.id}"`;
  const subtitle=isArtist?'Исполнитель':item.subtitle;
  const cls=isFavorite?'side-library-link':isArtist?'side-artist':isRelease?'side-mix side-release':isFolder?'side-mix side-folder':'side-mix';
  const isPinned=pinnedSet.has(item.pinKey);
  return `<button class="${cls}" ${action} data-pin-key="${esc(item.pinKey)}" data-item-type="${esc(item.type)}" data-tooltip-title="${esc(item.name)}" data-tooltip-sub="${esc(subtitle||'')}"><span class="${coverClass}" style="${artStyle}"><span class="thumb-glyph">${glyph}</span><span class="library-row-play">▶</span></span><span class="playlist-label"><b>${esc(item.name)}</b><small>${isPinned?`<span class="library-pin-inline" aria-hidden="true">${pinSvg}</span>`:''}${esc(subtitle||'')}</small></span></button>`;
 }).join(''):emptyText?`<div class="library-side-empty">${emptyText}</div>`:'';
 const closeExpandedIfOpen=()=>{if(document.body.classList.contains('sidebar-expanded'))window.setSidebarExpanded?.(false);};
 nav.querySelectorAll('[data-side-action="favorite"]').forEach(b=>b.onclick=e=>{if(e.target.closest('.library-row-play'))return;closeExpandedIfOpen();state.activeFilter='favorite';activeLibraryStyle='all';$$('.library-tags button').forEach(x=>x.classList.toggle('selected',x.dataset.libraryStyle==='all'));$$('.filter-chip').forEach(x=>x.classList.toggle('selected',x.dataset.filter==='favorite'));setPage('library');});
 nav.querySelectorAll('[data-pl]').forEach(b=>b.onclick=e=>{if(e.target.closest('.library-row-play'))return;closeExpandedIfOpen();openPlaylistId=b.dataset.pl;openPlaylistSnapshot=null;setPage('playlist');});
 nav.querySelectorAll('[data-side-release]').forEach(b=>b.onclick=e=>{if(e.target.closest('.library-row-play')){const rel=trackById(b.dataset.sideRelease);if(rel)toggleContextPlayback(allReleaseTracks(rel),{contextKey:getReleaseContextKey(rel),sourceLabel:rel.releaseTitle||rel.album||rel.title});return;}closeExpandedIfOpen();openAlbumTrackId=b.dataset.sideRelease;setPage('album');});
 nav.querySelectorAll('[data-side-artist]').forEach(b=>b.onclick=e=>{if(e.target.closest('.library-row-play')){const nm=b.dataset.sideArtist;const aTracks=allTracks().filter(t=>String(t.artist||'').split(/,\s*/).some(a=>a.trim().toLowerCase()===nm.toLowerCase()));if(aTracks.length)toggleContextPlayback(aTracks,{artist:nm,contextKey:`artist:${nm.toLowerCase()}`,sourceLabel:`${nm} · Популярное`});return;}closeExpandedIfOpen();openArtist(b.dataset.sideArtist);});
 nav.querySelectorAll('.side-library-link,.side-mix:not(.side-release)').forEach(b=>b.addEventListener('dblclick',()=>{const isFav=b.classList.contains('side-library-link'),pl=playlistById(b.dataset.pl),ids=isFav?state.favorites:(pl?.trackIds||[]);const tracks=ids.map(trackById).filter(Boolean);if(tracks.length)toggleContextPlayback(tracks,isFav?{contextKey:'favorites',sourceLabel:'Любимые треки'}:{playlistId:pl.id,contextKey:`playlist:${pl.id}`,sourceLabel:pl.name});}));
 $('#librarySortLabel').textContent=({recent:'Недавние',added:'По дате добавления',alpha:'По алфавиту',creator:'Автор'})[librarySort];
 const resetBtn=$('#libraryTabReset');
 if(resetBtn)resetBtn.hidden=libraryTab==='all';
 $$('.library-tabs-side [data-library-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.libraryTab===libraryTab&&libraryTab!=='all'));
 $$('.library-sort-menu [data-sort]').forEach(b=>b.classList.toggle('selected',b.dataset.sort===librarySort));
 $$('.library-view-options [data-view]').forEach(b=>b.classList.toggle('selected',b.dataset.view===libraryView));
 syncAllContextPlayButtons();
}
function playlistById(id){if(id===uploadedTracksId)return buildUploadedTracksPlaylist();if(id===weeklyDiscoveriesId)return buildWeeklyDiscoveriesPlaylist();if(id===releaseRadarId)return buildReleaseRadarPlaylist();if(id===telegramDownloadsId)return buildTelegramDownloadsPlaylist();if(typeof id==='string'&&id.startsWith('station:'))return buildVibeStationPlaylist(id);if(typeof id==='string'&&id.startsWith('genre-pl:'))return buildGenrePlaylistById(id);if(typeof id==='string'&&id.startsWith('curated:'))return buildCuratedMixPlaylist(id);const found=[...state.playlists,...authorPlaylists].find(p=>p.id===id);if(found)return found;if(openPlaylistSnapshot?.id===id)return openPlaylistSnapshot;return null;}
function formatAddedDateLabel(iso,index=0){
 if(iso){
  const diffDays=Math.max(0,Math.floor((Date.now()-new Date(iso).getTime())/86400000));
  if(diffDays===0)return 'Сегодня';
  if(diffDays===1)return '1 день назад';
  if(diffDays>=2&&diffDays<=4)return `${diffDays} дня назад`;
  if(diffDays<30)return `${diffDays} дней назад`;
  return new Date(iso).toLocaleDateString('ru-RU',{day:'numeric',month:'short',year:'numeric'});
 }
 return index<10?'1 день назад':'2 дня назад';
}
function renderPlaylistDetail(){
 const p=playlistById(openPlaylistId),box=$('#playlistDetail');if(!box)return;
 if(!p){box.innerHTML='<div class="empty-note">Выбери плейлист в медиатеке.</div>';return;}
 const allPlaylistTracks=(p.trackIds||[]).map(trackById).filter(Boolean),isTgPl=p.id===telegramDownloadsId,isUploadedPl=p.id===uploadedTracksId;
 const savedInAnyUserPl=new Set(state.playlists.flatMap(pl=>pl.trackIds||[]));
 const filteredPlaylistTracks=isTgPl
  ? allPlaylistTracks.filter(t=>{
     const isFav=state.favorites.includes(t.id);
     const isSaved=savedInAnyUserPl.has(t.id)||offlineTrackIds.has(t.id);
     if(tgPlaylistFilter==='favorite')return isFav;
     if(tgPlaylistFilter==='unfavorite')return !isFav;
     if(tgPlaylistFilter==='saved')return isSaved;
     if(tgPlaylistFilter==='unsaved')return !isSaved;
     return true;
    })
  : allPlaylistTracks;
 const tracks=filteredPlaylistTracks.filter(t=>!isTrackHidden(p.id,t.id)),idx=p.art??1,isWeekly=p.id===weeklyDiscoveriesId,isRadar=p.id===releaseRadarId,isStation=Boolean(p.station),isEditorialBanner=isWeekly||isRadar||isTgPl||isStation,isFolder=p.kind==='folder',inLibrary=isPlaylistInLibrary(p.id),first=allPlaylistTracks[0];
 const displayCover=isWeekly?weeklyDiscoveriesCover:isRadar?releaseRadarCover:isTgPl?telegramPlaylistCover:(p.cover||first?.cover||'');
 const coverStyle=displayCover?`background-image:url('${esc(displayCover)}')`:`background:radial-gradient(circle at 70% 25%,${art[idx%art.length][1]},transparent 44%),linear-gradient(145deg,${art[idx%art.length][0]},#151619)`;
 const isPlayingPl=!audio.paused&&tracks.some(t=>t.id===activeTrackId);
 const toggleTitle=inLibrary?(isFolder?'Удалить папку из медиатеки':'Удалить плейлист из медиатеки'):(isFolder?'Добавить папку в медиатеку':'Добавить плейлист в медиатеку');
 const checkCircleSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5 10 17l8.5-9.5"></path></svg>';
 const plusCircleSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"></path></svg>';
 const userName=cloudUser?.user_metadata?.username||cloudUser?.user_metadata?.display_name||cloudUser?.user_metadata?.name||cloudUser?.email?.split('@')[0]||'StevsMedia';
 const totalDur=formatDetailedDuration(tracks);
 const bannerArtUrl=isRadar?releaseRadarBanner:isWeekly?weeklyDiscoveriesCover:isTgPl?telegramPlaylistCover:(p.banner||displayCover);
 const bannerBadgeText=isStation?'СТАНЦИЯ · ДЛЯ ТЕБЯ':isTgPl?'ПЛЕЙЛИСТ · TELEGRAM':'ОТКРЫТЫЙ ПЛЕЙЛИСТ';
 const heroHtml=isEditorialBanner
  ? `<section class="playlist-hero weekly-banner-hero ${isRadar?'radar-banner-hero':''} ${isTgPl?'tg-banner-hero':''} ${isStation?'station-banner-hero':''}" style="--weekly-hero-art:url('${esc(bannerArtUrl)}')"><div class="weekly-banner-art ${isRadar?'radar-hero-art':''}" aria-hidden="true"></div><div class="weekly-banner-grid" aria-hidden="true"></div><div class="playlist-info weekly-banner-info"><span class="playlist-type">${bannerBadgeText}</span><h1>${esc(p.name)}</h1><p class="weekly-banner-desc">${esc(p.description||'Свежая музыка от любимых исполнителей и новые треки специально для тебя.')}</p><p class="weekly-banner-byline"><span class="weekly-sm-badge"><img src="./assets/app-icon-dark.png" alt="SM"></span><span>Только для тебя, <b>${esc(userName)}</b> • ${trackCountLabel(tracks.length)}${tracks.length?`, ${esc(totalDur)}`:''}</span></p></div></section>`
  : `<section class="playlist-hero"><div class="playlist-cover" style="${coverStyle}">${displayCover?'':`<span>${art[idx%art.length][2]}</span>`}<small>STEVSMEDIA</small></div><div class="playlist-info"><span class="playlist-type">${isFolder?'ПАПКА':p.curated?'ПОДБОРКА STEVSMEDIA':'ПЛЕЙЛИСТ'}</span><h1>${esc(p.name)}</h1><p><b>StevsMedia</b><span> · </span>${esc(p.subtitle||trackCountLabel(tracks.length))}</p>${p.description?`<p class="playlist-curated-desc">${esc(p.description)}</p>`:''}</div></section>`;
 const emptyBodyHtml=isRadar
  ? `<div class="weekly-onboarding-empty"><h3>Ты уже открыл все новинки без повторов</h3><p>Все доступные треки уже побывали в твоём «Радаре новинок» (${p.seenCount||0}). Как только выйдут новые релизы, они автоматически появятся здесь в следующую среду в 00:00.</p><div class="weekly-onboarding-actions"><button type="button" class="play-cta" id="weeklyExploreBrowse">Обзор каталога</button></div></div>`
  : isWeekly
  ? (p.exhausted
     ? `<div class="weekly-onboarding-empty"><h3>Ты открыл весь текущий каталог без повторов</h3><p>Все доступные треки уже побывали в твоих прошлых «Открытиях недели» (${p.seenCount||0}), а мы никогда не повторяем музыку. Как только появятся новые исполнители и релизы, они автоматически попадут сюда в понедельник 00:00 (США).</p><div class="weekly-onboarding-actions"><button type="button" class="play-cta" id="weeklyExploreBrowse">Обзор каталога</button></div></div>`
     : `<div class="weekly-onboarding-empty"><h3>Расскажи, какая музыка тебе по душе</h3><p>Послушай любой трек, добавь песню в «Любимые» или подпишись на исполнителя — мы сразу соберём персональные «Открытия недели» специально под твой вкус. Треки никогда не повторяются и обновляются каждый понедельник в 00:00 по времени США (ET).</p><div class="weekly-onboarding-actions"><button type="button" class="play-cta" id="weeklyExploreArtist">Открыть исполнителей</button><button type="button" class="soft-button" id="weeklyExploreBrowse">Обзор жанров</button></div></div>`)
  : '<div class="empty-note">В этом плейлисте пока нет треков. Добавь их через меню «＋» в строке трека.</div>';
 const tgFilterBarHtml=isTgPl
  ? `<div class="tg-pl-filter-bar" role="tablist" aria-label="Фильтр треков из Telegram">
      <button type="button" class="tg-pl-filter-chip ${tgPlaylistFilter==='all'?'selected':''}" data-tg-pl-filter="all">Все (${allPlaylistTracks.length})</button>
      <button type="button" class="tg-pl-filter-chip ${tgPlaylistFilter==='favorite'?'selected':''}" data-tg-pl-filter="favorite">Любимые</button>
      <button type="button" class="tg-pl-filter-chip ${tgPlaylistFilter==='unfavorite'?'selected':''}" data-tg-pl-filter="unfavorite">Нелюбимые</button>
      <button type="button" class="tg-pl-filter-chip ${tgPlaylistFilter==='saved'?'selected':''}" data-tg-pl-filter="saved">Сохранённые</button>
      <button type="button" class="tg-pl-filter-chip ${tgPlaylistFilter==='unsaved'?'selected':''}" data-tg-pl-filter="unsaved">Несохранённые</button>
     </div>`
  : '';
 const uploadedDropzoneHtml=isUploadedPl
  ? `<div class="uploaded-dropzone" id="uploadedDropzone">
      <div class="uploaded-dropzone-copy">
        <b>Загрузи свои аудиофайлы (MP3, WAV, FLAC, M4A, OGG)</b>
        <small>Перетащи файлы сюда или нажми кнопку — треки сохраняются локально и работают без интернета.</small>
      </div>
      <button type="button" class="play-cta" id="uploadedPickFilesBtn">＋ Загрузить треки</button>
     </div>`
  : '';
 box.innerHTML=`${heroHtml}<div class="playlist-toolbar spotify-toolbar ${isWeekly?'weekly-toolbar':''}"><button class="large-play spotify-play-btn" id="detailPlay" aria-label="${isPlayingPl?'Пауза':'Слушать'}">${isPlayingPl?pauseIconSvg:playIconSvg}</button><button class="snippet-launch" id="detailSnippets" title="Просмотреть фрагменты треков" aria-label="Просмотреть фрагменты треков" ${tracks.length?'':'disabled'}><span style="background-image:url('${esc(displayCover||'')}')">${displayCover?'':'◌'}</span></button><button class="control-button spotify-tb-icon ${shuffled?'selected':''}" id="detailShuffle" title="Перемешать" aria-label="Перемешать" aria-pressed="${shuffled}">${shuffleIconSvg(shuffleMode===2)}</button><button type="button" class="playlist-save-circle ${inLibrary?'saved':''}" id="detailTogglePlaylist" aria-label="${toggleTitle}" title="${toggleTitle}">${inLibrary?checkCircleSvg:plusCircleSvg}</button><button type="button" class="control-button spotify-tb-icon offline-dl-btn" id="detailDownload" title="Скачать треки для офлайн" aria-label="Скачать треки для офлайн">${downloadIconSvg}</button><span class="offline-progress-label" id="playlistOfflineProgress" hidden></span><button type="button" class="control-button spotify-tb-icon" id="detailMoreBtn" title="Другие действия" aria-label="Другие действия">•••</button><div class="library-toolbar-right"><span>Свой порядок</span><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg></div></div>${uploadedDropzoneHtml}${tgFilterBarHtml}<div class="track-table-head spotify-playlist-head"><span>#</span><span>Название</span><span>Альбом</span><span>Дата добавления</span><span class="head-duration-col" aria-label="Длительность"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg></span></div><div class="playlist-detail-rows spotify-playlist-rows">${filteredPlaylistTracks.length?filteredPlaylistTracks.map((t,i)=>row(t,i,{playlistId:p.id,addedAt:p.trackAddedAt?.[t.id]||null})).join(''):(isTgPl&&allPlaylistTracks.length?'<div class="empty-note">По выбранному фильтру треков нет.</div>':emptyBodyHtml)}</div>`;
 if(isUploadedPl){
  const dz=$('#uploadedDropzone');
  $('#uploadedPickFilesBtn')?.addEventListener('click',()=>$('#localAudioUploadInput')?.click());
  if(dz){
   dz.addEventListener('dragover',ev=>{ev.preventDefault();dz.classList.add('is-dragover');});
   dz.addEventListener('dragleave',()=>dz.classList.remove('is-dragover'));
   dz.addEventListener('drop',ev=>{ev.preventDefault();dz.classList.remove('is-dragover');void uploadLocalAudioFiles(ev.dataTransfer?.files);});
  }
  box.querySelectorAll('.track-row').forEach(rEl=>{
   const tid=rEl.querySelector('[data-play-track]')?.dataset.playTrack;
   if(!tid)return;
   const actions=rEl.querySelector('.row-actions')||rEl.lastElementChild;
   if(actions&&!rEl.querySelector('[data-del-upload]')){
    const delBtn=document.createElement('button');
    delBtn.type='button';delBtn.className='uploaded-delete-btn';delBtn.dataset.delUpload=tid;delBtn.title='Удалить загруженный файл';delBtn.textContent='✕';
    delBtn.onclick=ev=>{ev.stopPropagation();void deleteUploadedTrack(tid);};
    actions.appendChild(delBtn);
   }
  });
 }
 $$('#playlistDetail [data-tg-pl-filter]').forEach(btn=>btn.onclick=()=>{tgPlaylistFilter=btn.dataset.tgPlFilter||'all';renderPlaylistDetail();});
 const playVisible=()=>{if(!tracks.length){toast(isWeekly?'Сначала выбери исполнителя или послушай пару треков для подбора!':'В этом плейлисте нет доступных треков.');return;}toggleContextPlayback(tracks,{playlistId:p.id,contextKey:`playlist:${p.id}`,sourceLabel:p.name});};
 $('#detailPlay').onclick=playVisible;
 $('#detailShuffle').onclick=()=>{if(tracks.length)toggleShuffleFor(tracks,p.id);else toast('В этом плейлисте нет доступных треков.');};
 syncCollectionOfflineBtn($('#detailDownload'),tracks);
 $('#detailDownload').onclick=()=>toggleCollectionOffline(tracks,$('#detailDownload'),$('#playlistOfflineProgress'));
 $('#weeklyExploreArtist')?.addEventListener('click',()=>openArtist('BONES'));
 $('#weeklyExploreBrowse')?.addEventListener('click',()=>setPage('browse'));
 $('#detailSnippets')?.addEventListener('click',()=>openSnippetPlayer(p.id));
 $('#detailTogglePlaylist')?.addEventListener('click',()=>togglePlaylistInLibrary(p));
 $('#detailMoreBtn')?.addEventListener('click',event=>{
  event.stopPropagation();
  const menu=$('#trackActionMenu');if(!menu)return;
  const pinKey=`playlist:${p.id}`,pinned=isLibraryItemPinned(pinKey);
  trackMenuTrackId=null;
  libraryMenuTarget={pinKey,type:isFolder?'folder':'playlist',name:p.name,playlistId:p.id};
  const pinIcon='<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3l5 5-2 2-2.2-.8-3.8 3.8.7 4.3-1.4 1.4-4-4-4.8 4.8-1-1 4.8-4.8-4-4 1.4-1.4 4.3.7L14.8 7 14 4.8z"></path></svg>';
  const trashIcon='<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14"></path></svg>';
  const canRename=!isEditorialBanner&&!isTgPl&&inLibrary&&p.id;
  menu.innerHTML=`${inLibrary?`<button role="menuitem" data-library-action="pin">${pinIcon}<span>${pinned?'Открепить из медиатеки':'Закрепить в медиатеке'}</span></button>`:''}${canRename?`<button role="menuitem" data-library-action="rename">${trackActionIcons.details}<span>Переименовать</span></button>`:''}<button role="menuitem" class="${inLibrary?'danger-menu-item':''}" data-library-action="remove">${inLibrary?trashIcon:plusCircleSvg}<span>${inLibrary?(isFolder?'Удалить папку':'Удалить плейлист'):(isFolder?'Добавить папку':'Добавить плейлист')}</span></button><hr><button role="menuitem" data-library-action="rights">${trackActionIcons.details}<span>Обозначения прав</span></button>`;
  menu.hidden=false;
  const rect=event.currentTarget.getBoundingClientRect(),width=menu.offsetWidth||240,height=menu.offsetHeight||140;
  menu.style.left=`${Math.max(8,Math.min(rect.left,innerWidth-width-8))}px`;
  menu.style.top=`${Math.max(8,Math.min(rect.bottom+8,innerHeight-height-8))}px`;
 });
 $$('#playlistDetail [data-play-track]').forEach(b=>b.onclick=()=>{const trackId=b.dataset.playTrack;if(isTrackHidden(p.id,trackId))return;activeContextKey=`playlist:${p.id}`;playOrToggle(trackId,tracks);queuePlaylistId=p.id;queueSourceLabel=p.name||'Плейлист';syncAllContextPlayButtons();window.drawQueueDrawer?.();});
 $$('#playlistDetail [data-add-track]').forEach(b=>b.onclick=()=>openAddTrackDialog(b.dataset.addTrack));
 $$('#playlistDetail [data-download-track]').forEach(b=>b.onclick=()=>downloadTrack(b.dataset.downloadTrack));
 $$('#playlistDetail [data-rights-track]').forEach(b=>b.onclick=()=>openRightsForTrack(b.dataset.rightsTrack));
 $$('#playlistDetail [data-hide-playlist-track]').forEach(b=>b.onclick=()=>setPlaylistTrackHidden(p.id,b.dataset.hidePlaylistTrack,b.dataset.hidden!=='true'));
 $$('#playlistDetail [data-toggle-favorite]').forEach(b=>b.onclick=()=>toggleFavoriteTrack(b.dataset.toggleFavorite));
}

function formatTime(s){if(!Number.isFinite(s))return '0:00';return `${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;}
function formatDetailedDuration(list){const totalSec=Math.max(0,Math.round((list||[]).reduce((sum,t)=>sum+(Number(t?.duration)||120),0)));const hrs=Math.floor(totalSec/3600),mins=Math.floor((totalSec%3600)/60),secs=totalSec%60;if(hrs>0)return `${hrs} ч. ${mins} мин.`;return secs>0?`${mins} мин. ${secs} сек.`:`${mins} мин.`;}
function trackCountLabel(n){const last=n%10,lastTwo=n%100;const word=last===1&&lastTwo!==11?'трек':last>=2&&last<=4&&(lastTwo<12||lastTwo>14)?'трека':'треков';return `${n} ${word}`;}
function resolveCurrentContextTitle(t){
  if(typeof queueSourceLabel==='string'&&queueSourceLabel.trim())return queueSourceLabel.trim();
  if(queuePlaylistId){const pl=playlistById(queuePlaylistId);if(pl?.name)return pl.name;}
  if(t?.releaseTitle||t?.album)return t.releaseTitle||t.album;
  return 'Сейчас играет';
}
function openCurrentPlaybackContext(t){
  const ctxTitle=resolveCurrentContextTitle(t);
  if(ctxTitle==='Любимые треки'){setPage('library');return;}
  if(queuePlaylistId){openPlaylistId=queuePlaylistId;setPage('playlist');return;}
  if(ctxTitle.endsWith(' · Популярное')){openArtist(ctxTitle.replace(/ · Популярное$/,''));return;}
  if(t){openAlbumTrackId=t.id;setPage('album');}
}
function renderNowPlaying(t=activeTrackId?trackById(activeTrackId):null){
 const box=$('#nowPlayingPanel');if(!box)return;box.onmouseenter=()=>syncNowPanelHover(box,true);box.onmouseleave=()=>syncNowPanelHover(box,false);
 box.style.setProperty('--rail-peek-cover',t?.cover?`url("${t.cover}")`:`url("${weeklyDiscoveriesCover}")`);
 box.onclick=e=>{if(e.target.closest('#nowPanelToggle'))return;if(box.classList.contains('collapsed'))setNowPanelCollapsed(false);};
 if(!t){box.innerHTML=`<div class="now-panel-head"><div class="now-panel-title-wrap"><button type="button" class="control-button panel-toggle-button now-hide-left-btn" id="nowPanelToggle" aria-label="Скрыть правую панель" title="Скрыть правую панель">${nowPanelToggleIconSvg(box.classList.contains('collapsed'))}</button><b>Сейчас играет</b></div><div class="now-panel-head-actions"></div></div><div class="now-panel-empty"><span>♫</span><b>Выбери трек</b><small>Здесь появятся обложка, артист и похожие треки.</small></div>`;mountNowPanelRail(box);setNowPanelCollapsed(box.classList.contains('collapsed'),false);$('#nowPanelToggle').onclick=e=>{e.stopPropagation();toggleNowPanel();};return;}
 const i=(t.art||0)%art.length,coverStyle=t.cover?`background-image:url('${esc(t.cover)}')`:`background-image:radial-gradient(circle at 68% 27%,${art[i][1]},transparent 40%),linear-gradient(145deg,${art[i][0]},#111214)`;
 const ctxTitle=resolveCurrentContextTitle(t);
 const similarTracks=allTracks().filter(x=>x.id!==t.id&&((t.style&&x.style===t.style)||(t.artist&&String(t.artist).split(/,\s*/).some(a=>String(x.artist||'').split(/,\s*/).includes(a))))).slice(0,6);
 const panelSimilarHtml=similarTracks.map(q=>{const qThumb=q.cover?`<span class="up-next-cover" style="background:center/cover url('${esc(q.cover)}')"></span>`:cover(q.art||0,'up-next-cover');return `<button class="up-next-row" data-play-similar="${q.id}">${qThumb}<span class="up-next-meta"><b>${esc(q.title)}</b><small>${esc(q.artist||'Локальный файл')}</small></span><i>▶</i></button>`;}).join('')||'<small class="empty-queue">Похожие треки пока не найдены.</small>';
 const primaryArtistName=String(t.artist||'StevsMedia').split(/,\s*/)[0].trim();
 const artistProf=findArtistProfile(primaryArtistName);
 const cachedGlobalArt=globalArtistCache.get(`name:${primaryArtistName.toLowerCase()}`)?.artist||null;
 const artistBannerImg=artistProf?.banner||artistProf?.avatar||cachedGlobalArt?.banner||cachedGlobalArt?.avatar||t.cover||'';
 const artistListenersVal=cachedGlobalArt?.monthlyListeners||cachedGlobalArt?.fans||getLiveArtistListeners(primaryArtistName);
 const isArtistFollowed=followedArtists().has(primaryArtistName);
 const nextQueueId=(queueIndex>=0&&queue[queueIndex+1])?queue[queueIndex+1]:null;
 const nextQueueTrack=nextQueueId?trackById(nextQueueId):null;
 const nextQueueCardHtml=nextQueueTrack?`
   <section class="now-queue-card" id="nowPanelNextQueueCard">
     <div class="now-queue-head">
       <b>Далее в очереди</b>
       <button type="button" class="now-queue-open-btn" id="nowPanelOpenQueueBtn">Открыть очередь</button>
     </div>
     <button type="button" class="up-next-row now-queue-next-row" id="nowPanelPlayNextQueue">
       ${nextQueueTrack.cover?`<span class="up-next-cover" style="background:center/cover url('${esc(nextQueueTrack.cover)}')"></span>`:cover(nextQueueTrack.art||0,'up-next-cover')}
       <span class="up-next-meta"><b>${esc(nextQueueTrack.title)}</b><small>${esc(nextQueueTrack.artist||'StevsMedia')}</small></span>
       <i>▶</i>
     </button>
   </section>`:'';
 const isSavedFav=state.favorites.includes(t.id);
 const expandSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 4.5h5v5M19.5 4.5l-6 6M9.5 19.5h-5v-5M4.5 19.5l6-6"></path></svg>';
 const shareBoxSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0-12-4 4m4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"></path></svg>';
 const saveIconSvg=isSavedFav
   ? '<svg class="now-save-svg is-saved" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"></circle><path d="M8.2 12.4 10.9 15.1 16.2 9.4" fill="none" stroke="#090a0e" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"></path></svg>'
   : '<svg class="now-save-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.2"></circle><path d="M12 8v8M8 12h8"></path></svg>';
 box.innerHTML=`<div class="now-panel-head has-track"><div class="now-panel-title-wrap"><button type="button" class="control-button panel-toggle-button now-hide-left-btn" id="nowPanelToggle" aria-label="Скрыть правую панель" title="Скрыть правую панель">${nowPanelToggleIconSvg(box.classList.contains('collapsed'))}</button><button type="button" class="now-panel-context now-panel-context-btn" id="nowPanelContextBtn" title="${esc(ctxTitle)}">${esc(ctxTitle)}</button></div><div class="now-panel-head-actions"><button type="button" class="control-button now-head-icon-btn" id="nowPanelMenuButton" aria-label="Другие действия" title="Другие действия">${trackActionIcons.menu}</button><button type="button" class="control-button now-head-icon-btn now-expand-btn" id="nowPanelExpandBtn" aria-label="Развернуть режим просмотра" title="Развернуть режим просмотра">${expandSvg}</button></div></div><div class="now-panel-body"><div class="now-panel-art ${t.cover?'has-cover':''}" style="${coverStyle}"><span>${art[i][2]}</span></div><div class="now-panel-details"><canvas class="audio-visualizer" id="audioVisualizer" aria-label="Аудиовизуализатор"></canvas><div class="now-panel-meta"><div><h2>${esc(t.title)}</h2><p class="now-artist-links">${artistLinksHtml(t.artist||'Локальный файл')}</p></div><div class="now-panel-meta-actions"><button type="button" class="now-share-button" id="nowPanelShare" aria-label="Поделиться треком" title="Поделиться">${shareBoxSvg}</button><button type="button" class="now-save-button ${isSavedFav?'saved':''}" id="nowPanelFavorite" aria-label="${isSavedFav?'Удалить из любимых':'Добавить в любимые'}" title="${isSavedFav?'Удалить из любимых':'Добавить в любимые'}">${saveIconSvg}</button></div></div><div class="now-panel-rights">${rightsBadge(t)}</div><nav class="now-panel-tabs" role="tablist" aria-label="Информация о воспроизведении"><button class="selected" role="tab" aria-selected="true" data-panel-tab="about">Об исполнителе</button><button role="tab" aria-selected="false" data-panel-tab="similar">Похожие</button></nav><section class="now-panel-tab-content" data-panel-content="about"><section class="artist-info-card artist-info-visual" id="nowPanelArtistCard">${artistBannerImg?`<div class="artist-info-banner" id="nowPanelArtistBanner" style="background-image:url('${esc(artistBannerImg)}')"><span>Об исполнителе</span></div>`:'<b>Об исполнителе</b>'}<div class="artist-info-body"><div class="now-artist-body-row"><div><strong class="now-artist-links">${artistLinksHtml(t.artist||'Локальный файл')}</strong><small id="nowPanelArtistListeners">${formattedMetric(artistListenersVal)} ${pluralizeListeners(artistListenersVal)} за месяц</small></div><button type="button" class="now-artist-follow-pill ${isArtistFollowed?'following':''}" id="nowPanelFollowArtist">${isArtistFollowed?'Вы подписаны':'Подписаться'}</button></div></div></section>${nextQueueCardHtml}<div class="panel-track-facts"><b>${esc(t.title)}</b><span>${esc(t.releaseTitle||t.album||'StevsMedia')}</span><span>${esc(t.year||'')}</span></div></section><section class="now-panel-tab-content" data-panel-content="similar" id="nowPanelSimilarBox" hidden>${panelSimilarHtml}</section></div></div>`;
 mountNowPanelRail(box);setNowPanelCollapsed(box.classList.contains('collapsed'),false);
 $('#nowPanelToggle').onclick=e=>{e.stopPropagation();toggleNowPanel();};
 $('#nowPanelContextBtn').onclick=e=>{e.stopPropagation();openCurrentPlaybackContext(t);};
 $('#nowPanelMenuButton').onclick=e=>{e.stopPropagation();openTrackActionMenu(t.id,e.currentTarget);};
 $('#nowPanelExpandBtn').onclick=e=>{e.stopPropagation();window.toggleTheaterView?.();};
 $('#nowPanelFavorite').onclick=()=>{toggleFavoriteTrack(t.id);syncPlayerFavoriteBtn(state.favorites.includes(t.id));renderNowPlaying(t);};
 $('#nowPanelFollowArtist')?.addEventListener('click',()=>{toggleArtistFollow(primaryArtistName);renderNowPlaying(t);});
 $('#nowPanelOpenQueueBtn')?.addEventListener('click',()=>$('#queueButton')?.click());
 $('#nowPanelPlayNextQueue')?.addEventListener('click',()=>{if(nextQueueTrack)playTrack(nextQueueTrack.id,queue.map(trackById).filter(Boolean),true);});
 // Hydrate live Global Artist photo/listeners & Global Similar tracks asynchronously!
 const forTrackId=t.id;
 if(!artistProf&&primaryArtistName&&isAppOnline()){
   void fetchGlobalArtist(primaryArtistName).then(info=>{
     if(!info?.artist||activeTrackId!==forTrackId)return;
     const bannerEl=$('#nowPanelArtistBanner');
     const img=info.artist.banner||info.artist.avatar||'';
     if(bannerEl&&img)bannerEl.style.backgroundImage=`url('${img}')`;
     const lisEl=$('#nowPanelArtistListeners');
     const cnt=info.artist.monthlyListeners||info.artist.fans||0;
     if(lisEl&&cnt)lisEl.textContent=`${formattedMetric(cnt)} ${pluralizeListeners(cnt)} за месяц`;
   });
 }
 if(isAppOnline()){
   void resolveGlobalMusicApiBase().then(async apiBase=>{
     if(!apiBase||activeTrackId!==forTrackId)return;
     try{
       const qs=new URLSearchParams({artist:primaryArtistName,title:t.title||'',id:t.id||'',limit:'8'});
       const r=await fetch(`${apiBase}/api/music/similar?${qs.toString()}`);
       if(!r.ok||activeTrackId!==forTrackId)return;
       const d=await r.json().catch(()=>null);
       const gSim=(d?.tracks||[]).map(x=>registerGlobalTrack(x,apiBase)).filter(Boolean);
       if(!gSim.length||activeTrackId!==forTrackId)return;
       const simBox=$('#nowPanelSimilarBox');
       if(!simBox)return;
       simBox.innerHTML=gSim.map(q=>{
         const qThumb=q.cover?`<span class="up-next-cover" style="background:center/cover url('${esc(q.cover)}')"></span>`:cover(q.art||0,'up-next-cover');
         return `<button class="up-next-row" data-play-similar="${esc(q.id)}">${qThumb}<span class="up-next-meta"><b>${esc(q.title)}</b><small>${esc(q.artist||'StevsMedia')}</small></span><i>▶</i></button>`;
       }).join('');
       simBox.querySelectorAll('[data-play-similar]').forEach(btn=>btn.onclick=()=>{
         const item=trackById(btn.dataset.playSimilar);
         if(item)playTrack(item.id,[item,...gSim.filter(x=>x.id!==item.id)],false,{sourceLabel:'Похожие треки'});
       });
     }catch{}
   });
 }
 $('#nowPanelShare').onclick=async()=>{const url=location.href.split('#')[0]+`#track-${encodeURIComponent(t.id)}`;const shareData={title:t.title,text:`${t.title} — ${t.artist||'StevsMedia'}`,url};try{if(navigator.share)await navigator.share(shareData);else{await navigator.clipboard.writeText(url);toast('Ссылка на трек скопирована.');}}catch(err){if(err?.name!=='AbortError')toast(`${t.title} — ${t.artist||'StevsMedia'}`);}};
 $$('[data-panel-tab]',box).forEach(button=>button.onclick=()=>{$$('[data-panel-tab]',box).forEach(tab=>{const selected=tab===button;tab.classList.toggle('selected',selected);tab.setAttribute('aria-selected',String(selected));});$$('[data-panel-content]',box).forEach(panel=>panel.hidden=panel.dataset.panelContent!==button.dataset.panelTab);});$$('[data-play-similar]',box).forEach(button=>button.onclick=()=>{const item=trackById(button.dataset.playSimilar);if(item)playTrack(item.id,[item,...similarTracks.filter(x=>x.id!==item.id)],false,{sourceLabel:'Похожие треки'});});drawAudioVisualizer();$$('[data-rights-track]',box).forEach(b=>b.onclick=()=>openRightsForTrack(b.dataset.rightsTrack));
 window.renderTheaterView?.();
}
function updateMediaSession(track=activeTrackId?trackById(activeTrackId):null){if(!('mediaSession'in navigator)||!track)return;try{navigator.mediaSession.metadata=new MediaMetadata({title:track.title,artist:track.artist||'StevsMedia',album:track.album||'StevsMedia',artwork:track.cover?[{src:new URL(track.cover,document.baseURI).href,sizes:'512x512',type:'image/jpeg'}]:[]});navigator.mediaSession.setActionHandler('play',()=>audio.play());navigator.mediaSession.setActionHandler('pause',()=>audio.pause());navigator.mediaSession.setActionHandler('previoustrack',()=>$('#prevBtn').click());navigator.mediaSession.setActionHandler('nexttrack',()=>$('#nextBtn').click());navigator.mediaSession.setActionHandler('seekto',event=>{if(Number.isFinite(event.seekTime))audio.currentTime=event.seekTime;});}catch(error){console.debug('Media Session metadata unavailable:',error);}}
function showUpdates(tab='platform'){
  const dialog=$('#updatesDialog'),content=$('#updatesContent');
  $$('[data-update-tab]').forEach(b=>b.classList.toggle('selected',b.dataset.updateTab===tab));
  content.innerHTML=tab==='platform'
    ? `<article class="update-card update-card-featured">
        <span>ВЕРСИЯ 2.3.0 · МГНОВЕННЫЙ ЗАПУСК, ЧИСТЫЙ ВХОД И ТИПОГРАФИКА</span>
        <b>StevsMedia v2.3.0 — Устранён возврат старого окна входа, ускорен запуск треков и убраны 30-секундные обрывы в браузере</b>
        <p>• <b>Полностью удалена устаревшая панель входа с паролем</b>: на сайте и в приложении теперь всегда открывается только современный беспарольный вход (6-значный код на Gmail, Google, Apple и живой QR-код) — без миганий и перезаписи.<br>
        • <b>Мгновенный старт музыки (без задержек и 30-сек превью)</b>: добавлены persistent keep-alive соединения, кеш YouTube videoId на сервере, предзагрузка при наведении на трек, пакетный prefetch первых треков и очереди (+2 вперёд), а также принудительное обновление адреса туннеля при ротации.<br>
        • <b>Стабильный туннель и живая телеметрия движка</b>: watchdog больше не сбрасывает рабочий туннель из-за одного сетевого лага; в Настройках появился индикатор активного аудиодвижка и задержки (мс).<br>
        • <b>Типографика и инфографика</b>: включён оптический кернинг, табличные цифры для всех таймингов/счётчиков/чартов и выверенная иерархия отступов.</p>
      </article>
      <article class="update-card">
        <span>ВЕРСИЯ 2.2.0 · АВТОНОМНЫЙ ДВИЖОК, ПЕРЕНОС КОЛЛЕКЦИИ И ЗАГРУЗКИ</span>
        <b>StevsMedia v2.2.0 — Полные треки без 30-секундных обрывов на Windows/Mac, перенос из Spotify и Яндекс Музыки, «Загруженные треки» и регулятор скорости</b>
        <p>• <b>Встроенный локальный музыкальный движок в приложении Windows и macOS</b>: полные треки (без 30-секундных обрывов!), профили любых артистов и альбомы теперь работают автономно на каждом ПК без зависимости от внешнего туннеля.<br>
        • <b>Полный перенос коллекции (Spotify, Яндекс Музыка, YouTube Music, Deezer, CSV)</b>: вставь ссылку на плейлист или «Мне нравится» (или загрузи Exportify CSV) — все треки перенесутся в «Любимые треки» и/или отдельный плейлист с мгновенной адаптацией «Открытий недели» и «Радара новинок».<br>
        • <b>«Загруженные треки» и скачивание</b>: загружай свои MP3 / WAV / FLAC / M4A прямо в медиатеку (сохраняются навсегда на устройстве и работают офлайн), плюс скачивание любого трека в 1 клик.<br>
        • <b>Управление в стиле Spotify (open-ui) и панель задач Windows</b>: добавлена тактильная шкала скорости воспроизведения (0.5× – 2.0× · Slowed / Sped Up) и нативные кнопки управления воспроизведением на панели задач Windows.</p>
      </article>
      <article class="update-card">
        <span>ВЕРСИЯ 2.1.0 · ЖИВАЯ ПЕРСОНАЛИЗАЦИЯ КАК В SPOTIFY</span>
        <b>StevsMedia v2.1.0 — Персональные исполнители, альбомы и «Похоже на …» под твой вкус и поиск</b>
        <p>• <b>Двойной музыкальный каталог</b>: добавлена официальная свободная музыка без авторских прав (Audius / Creative Commons) рядом с мировым каталогом (100M+ треков с АП). В поиске появились фильтры «Все / С АП · 100M+ / Без АП · CC» и мгновенное добавление трека в «Любимые» или плейлист в один клик.<br>
        • <b>Синхронные тексты песен (🎤)</b>: живой текст с подсветкой строк и перемоткой по клику на любую строчку (база LRCLIB).<br>
        • <b>Исправлен счётчик устройств (StevsMedia Connect)</b>: теперь MacBook, Браузер, iPhone и привязанный Telegram объединяются в единый реестр аккаунта (работает и с Google, и с входом по коду Gmail) и отображаются все вместе с инфографикой экосистемы в Профиле.<br>
        • <b>Типографика, инфографика и Telegram Mini App</b>: доработана оптическая типографика заголовков и табличных чисел, добавлена инфографика состава медиатеки, а поиск в Telegram Mini App переведён на глобальный каталог с мгновенным воспроизведением.</p>
      </article>
      <article class="update-card">
        <span>ВЕРСИЯ 1.8.0 · МИРОВОЙ КАТАЛОГ И LIQUID GLASS</span>
        <b>StevsMedia v1.8.0 — Глобальный музыкальный агрегатор (100M+ треков) и Liquid Glass Menu Bar</b>
        <p>• <b>Мировой музыкальный агрегатор</b>: подключён глобальный каталог (100M+ треков, любые исполнители, полные альбомы и мировые чарты) с быстрым студийным потоковым воспроизведением полной длины на macOS, Windows, сайте, iPhone, iPad и Android.<br>
        • <b>Страницы любых исполнителей и альбомов</b>: нажимай на любого мирового артиста в поиске или чартах — открываются популярные треки, дискография, похожие исполнители и полные треклисты альбомов.<br>
        • <b>Apple Liquid Glass в Menu Bar macOS</b>: мини-плеер в строке меню стал полностью прозрачным матовым стеклом с адаптацией под тёмную и светлую темы macOS, без лишней картинки на фоне.<br>
        • <b>Telegram-бот</b>: точный подбор студийного аудио (- Topic / Official Audio) без разговоров и подкастов, поддержка ссылок Spotify / YouTube / SoundCloud / Apple Music.</p>
      </article>
      <article class="update-card">
        <span>ВЕРСИЯ 1.7.1 · НОВОЕ ЛОГО SM И ПЛЕЙЛИСТЫ</span>
        <b>StevsMedia v1.7.1 — Адаптивное лого (тёмная/светлая тема) и плейлисты как в Spotify</b>
        <p>• <b>Telegram-медиатека</b>: загрузки, избранное, недавние треки и плейлисты отображаются карточками с названием, артистом и обложкой; плейлисты можно переименовать, удалить и отправить в чат.<br>
        • <b>Подключение экосистемы</b>: единая карточка статуса и отключения для сайта, macOS, Windows, iPhone, Android и Telegram Mini App; исправлена обработка статуса подключения.<br>
        • <b>Настройки и языки</b>: поисковый выбор из 57 языков, панель настроек в стиле музыкальных сервисов, обновлённые версии для телефона и планшета.<br>
        • <b>Надёжность</b>: светлая тема с контрастным текстом, обновлённая синхронизация библиотек и точный статус офлайн-загрузки.</p>
      </article>
      <article class="update-card">
        <span>ВЕРСИЯ 1.5.1 · ОПТИМИЗАЦИЯ И QA-РЕЛИЗ</span>
        <b>StevsMedia v1.5.1 — Автономный Android APK, проверенные профили артистов и полировка интерфейса</b>
        <p>• <b>Автономный Android APK (Release)</b>: исправлен запуск на реальных телефонах, устранена авто-пауза через 2 секунды при синхронизации Connect, открываются все окна Профиля и Настроек, добавлена шестерёнка настроек на Главной.<br>
        • <b>Оптимизация без лагов и треска звука</b>: переработана частота ререндеров плеера, на мобильных устройствах отключён тяжёлый Web Audio/blur-оверхед, убран тяжёлый 2D-canvas с Главной — интерфейс работает плавно и звук чистый.<br>
        • <b>Исполнители и «Открытия недели»</b>: подтверждённые профили (галочки, аватарки, баннеры и официальные соцсети) для BONES, Xavier Wulf, Chris Travis, Brevin Kim и eliozie; в «Открытиях недели» теперь 30 треков без повторов.<br>
        • <b>Умный Play / Pause</b>: повторное нажатие кнопки Play на активном плейлисте, альбоме или артисте ставит музыку на паузу и продолжает с того же места, а не запускает с первого трека.<br>
        • <b>Полная QA-проверка (ПК, планшеты, телефоны, Светлая тема)</b>: исправлена горизонтальная прокрутка Настроек, контраст в теме Frost Light, верхняя панель и поиск на iPhone/Android, компактный гостевой баннер, нижняя навигация и убрана лишняя кнопка локального импорта.</p>
      </article>
      <article class="update-card">
        <span>ВЕРСИЯ 1.5.0 · КРУПНОЕ ОБНОВЛЕНИЕ</span>
        <b>StevsMedia v1.5.0 — Единая экосистема, Spotify-главная и защита StevsMedia Shield</b>
        <p>• <b>StevsMedia Connect (единый аккаунт)</b>: мгновенная синхронизация воспроизведения между macOS, Windows, браузером, iPhone и Android с передачей трека с точностью до секунды и пультом управления устройствами.<br>
        • <b>StevsMedia Shield (экстренная защита аккаунтов)</b>: многоуровневая защита, шифрование токенов в Keychain / DPAPI / SecureStore, контроль целостности сессии, защита от XSS/подмены сервера и глобальный экстренный выход со всех устройств.<br>
        • <b>Новая главная в стиле Spotify, Итоги в сторис, очередь и 4 темы оформления</b>.</p>
      </article>
      <article class="update-card">
        <span>ВЕРСИЯ 1.1.0 · ПРОШЛЫЙ РЕЛИЗ</span>
        <b>Каталог BONES (150 треков), Эквалайзер и Веб-платформа</b>
        <p>Добавлен полный каталог BONES (150 треков и 63 альбома), 6-полосный Web Audio эквалайзер, универсальные Фрагменты, мини-плеер в Menu Bar macOS и браузерный сайт.</p>
      </article>`
    : `<article class="update-card"><span>НОВЫЕ РЕЛИЗЫ · v2.0.0</span><b>Мировой каталог (100M+ треков), свободная музыка (CC) и ${trackCountLabel(allTracks().length)} локально</b><p>Любой мировой трек (включая GTA 6, Miyagi, Travis Scott, The Weeknd и т.д.) играет нативно в приложении и на сайте без ошибок кодеков, «Открытия недели» и «Радар новинок» подстраиваются под вкус без повторов, а «Плейлист Telegram» появляется автоматически при подключении.</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;"><button class="soft-button" id="updatesOpenBones">Открыть BONES</button><button class="soft-button" id="updatesOpenQmiir">Открыть QMIIR</button><button class="soft-button" id="updatesOpenTracks">Все треки</button></div></article>`;
  if(!dialog.open)dialog.showModal();
  if(tab==='releases'){
    $('#updatesOpenTracks')?.addEventListener('click',()=>{dialog.close();setPage('new');});
    $('#updatesOpenBones')?.addEventListener('click',()=>{dialog.close();openArtist('BONES');});
    $('#updatesOpenQmiir')?.addEventListener('click',()=>{dialog.close();openArtist('QMIIR');});
  }
  localStorage.setItem('stevsmedia-updates-read-v2.3.0','true');
  $('#updatesUnread').hidden=true;
}
$('#updatesButton').onclick=()=>showUpdates('platform');$('#friendsButton').onclick=()=>{if(typeof window.openFriendsModal==='function')window.openFriendsModal();else $('#friendsDialog').showModal();};$$('[data-update-tab]').forEach(b=>b.onclick=()=>showUpdates(b.dataset.updateTab));$$('[data-close-dialog]').forEach(b=>b.onclick=()=>$('#'+b.dataset.closeDialog).close());if($('#inviteFriends'))$('#inviteFriends').onclick=async()=>{try{await navigator.clipboard.writeText(location.href);toast('Ссылка на StevsMedia скопирована.');}catch{toast('Скопируй адрес StevsMedia из адресной строки.');}};if(localStorage.getItem('stevsmedia-updates-read-v2.3.0'))$('#updatesUnread').hidden=true;
(function syncSystemAppleTouchIcon(){try{const mq=window.matchMedia?.('(prefers-color-scheme: light)');const apply=()=>{const el=document.getElementById('smAppleTouchIcon');if(el)el.setAttribute('href',mq?.matches?'./assets/apple-touch-icon-light.png':'./assets/apple-touch-icon.png');};apply();mq?.addEventListener?.('change',apply);}catch{}})();
$$('[data-home-filter]').forEach(button=>button.onclick=()=>applyHomeFilter(button.dataset.homeFilter));$$('.carousel-arrow').forEach(button=>button.onclick=()=>{const track=$(`#${button.dataset.carousel}`);if(track)track.scrollBy({left:(button.classList.contains('prev')?-1:1)*Math.max(260,track.clientWidth*.78),behavior:'smooth'});});
function drawAudioVisualizer(){const canvas=$('#audioVisualizer');if(!canvas)return;cancelAnimationFrame(visualizerFrame);if(document.body.classList.contains('sm-v2')||!canvas.clientWidth||!canvas.clientHeight)return;const ctx=canvas.getContext('2d');if(!ctx)return;const bars=32,gap=3;let values=new Uint8Array(analyser?.frequencyBinCount||bars);const draw=()=>{if(!canvas.isConnected||document.hidden||!canvas.clientWidth||!canvas.clientHeight){visualizerFrame=0;return;}if(analyser&&values.length!==analyser.frequencyBinCount)values=new Uint8Array(analyser.frequencyBinCount);const ratio=Math.min(window.devicePixelRatio||1,2),width=canvas.clientWidth,height=canvas.clientHeight;if(canvas.width!==Math.round(width*ratio)||canvas.height!==Math.round(height*ratio)){canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);}ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,width,height);const barWidth=Math.max(2,(width-gap*(bars-1))/bars);if(analyser&&audioContext?.state==='running'&&!audio.paused)analyser.getByteFrequencyData(values);const color=document.documentElement.style.getPropertyValue('--accent').trim()||'#d7d9de';ctx.fillStyle=color;for(let i=0;i<bars;i++){const level=analyser&&!audio.paused?values[Math.floor(i*values.length/bars)]/255:0.08;const barHeight=Math.max(2,level*(height-2));ctx.globalAlpha=analyser&&!audio.paused?0.9:0.28;ctx.fillRect(i*(barWidth+gap),height-barHeight,barWidth,barHeight);}ctx.globalAlpha=1;if(!audio.paused)visualizerFrame=requestAnimationFrame(draw);else visualizerFrame=0;};draw();}
const isMobileTouchDevice=(typeof navigator!=='undefined'&&/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent||''))||(typeof window!=='undefined'&&window.matchMedia?.('(pointer: coarse)')?.matches);
function enableAudioVisualizer(force=false){if(isMobileTouchDevice&&!force&&!audioContext)return;try{const AudioContextClass=window.AudioContext||window.webkitAudioContext;if(!AudioContextClass)return;if(!audioContext){try{audioContext=new AudioContextClass({latencyHint:'playback'});}catch{audioContext=new AudioContextClass();}analyser=audioContext.createAnalyser();analyser.fftSize=128;const chA=$('#audioPlayer'),chB=$('#audioPlayerB'),gainA=audioContext.createGain(),gainB=audioContext.createGain(),preMix=audioContext.createGain(),masterGain=audioContext.createGain();const eqFreqs=[60,150,400,1000,2400,15000];const eqFilters=eqFreqs.map((freq,idx)=>{const f=audioContext.createBiquadFilter();f.type=idx===0?'lowshelf':idx===eqFreqs.length-1?'highshelf':'peaking';f.frequency.value=freq;f.Q.value=1.1;f.gain.value=0;return f;});mediaSourceNode=audioContext.createMediaElementSource(chA);const sourceB=chB?audioContext.createMediaElementSource(chB):null;mediaSourceNode.connect(gainA);gainA.connect(preMix);if(sourceB){sourceB.connect(gainB);gainB.connect(preMix);}let chain=preMix;for(const f of eqFilters){chain.connect(f);chain=f;}chain.connect(masterGain);masterGain.connect(analyser);analyser.connect(audioContext.destination);window.stevsAudioGraph={ctx:audioContext,analyser,channels:new Map([[chA,gainA],...(chB?[[chB,gainB]]:[])]),eqFilters,masterGain,preMix};window.dispatchEvent(new CustomEvent('stevsmedia:audio-graph-ready'));}if(audioContext.state==='suspended')void audioContext.resume().catch(error=>console.warn('Audio visualizer resume failed:',error));}catch(error){console.warn('Audio visualizer unavailable; playback continues without it.',error);}drawAudioVisualizer();}
let playbackToken=0;
function updateAmbientBackdrop(track){const layer=$('#ambientBackdrop');if(!layer)return;const image=track?.cover||'./assets/stevsmedia-hero.png';const tint=art[(track?.art||0)%art.length][1];document.documentElement.style.setProperty('--track-glow',tint);layer.style.backgroundImage=`url("${image}")`;layer.classList.remove('ambient-in');void layer.offsetWidth;layer.classList.add('ambient-in');}
let userPlaybackSpeed=Math.max(0.5,Math.min(2,Number(localStorage.getItem('stevsmedia-playback-speed-v1'))||1));
let userPreservePitch=localStorage.getItem('stevsmedia-preserve-pitch-v1')!=='0';
function applyTrackRate(el,track){if(!el)return 1;const baseRate=Number(track?.playbackRate)||1;const rate=Math.max(0.5,Math.min(2,Number((baseRate*userPlaybackSpeed).toFixed(2))));try{el.defaultPlaybackRate=rate;el.playbackRate=rate;const keepPitch=Math.abs(baseRate-1)<0.01?userPreservePitch:false;if('preservesPitch' in el)el.preservesPitch=keepPitch;else if('webkitPreservesPitch' in el)el.webkitPreservesPitch=keepPitch;}catch{}return rate;}
function effectiveDuration(el=audio,track=activeTrackId?trackById(activeTrackId):null){const baseRate=Number(track?.playbackRate)||1;const rate=Math.max(0.5,Math.min(2,baseRate*userPlaybackSpeed));const raw=Number(el?.duration);if(Number.isFinite(raw)&&raw>0)return raw/rate;return Number(track?.duration)||0;}
function effectiveCurrentTime(el=audio,track=activeTrackId?trackById(activeTrackId):null){const baseRate=Number(track?.playbackRate)||1;const rate=Math.max(0.5,Math.min(2,baseRate*userPlaybackSpeed));const cur=Number(el?.currentTime);return Number.isFinite(cur)?cur/rate:0;}
const playLogPrefix='stevsmedia-play-log-v1::';
let lastPlayLogKey='',lastPlayLogTs=0;
function getPlayLog(userKey=getWeeklyUserKey()){
  try{
    const arr=JSON.parse(localStorage.getItem(playLogPrefix+userKey)||'[]');
    return Array.isArray(arr)?arr:[];
  }catch{return [];}
}
function recordPlayLogEvent(track){
  if(!track||!track.id||window.stevsPrefs?.privateSession)return;
  const now=Date.now();
  const userKey=getWeeklyUserKey();
  const dedupeKey=`${userKey}:${track.id}`;
  if(dedupeKey===lastPlayLogKey&&now-lastPlayLogTs<15000)return;
  lastPlayLogKey=dedupeKey;
  lastPlayLogTs=now;
  const list=getPlayLog(userKey);
  list.push({id:track.id,ts:now,dur:Math.max(30,Math.round(Number(track.duration)||150))});
  try{localStorage.setItem(playLogPrefix+userKey,JSON.stringify(list.slice(-2500)));}catch{}
}
window.stevsPlayLogApi={getLog:getPlayLog,getUserKey:getWeeklyUserKey};
function setCurrentTrack(t){if(t?.isGlobal)persistGlobalTrack(t);if(t?.artist)recordTasteSignal({artist:t.artist,weight:2.6});activeTrackId=t.id;localStorage.setItem('stevsmedia-current-track-v1',t.id);if(!window.stevsPrefs?.privateSession){const recent=(()=>{try{return JSON.parse(localStorage.getItem('stevsmedia-recently-played-v1')||'[]');}catch{return [];}})();localStorage.setItem('stevsmedia-recently-played-v1',JSON.stringify([t.id,...recent.filter(id=>id!==t.id)].slice(0,30)));recordPlayLogEvent(t);}updateAmbientBackdrop(t);$$('.track-row').forEach(r=>{const current=r.querySelector('[data-play-track]')?.dataset.playTrack===t.id;r.classList.toggle('is-playing',current);r.classList.remove('is-audio-playing');});renderHomeRails();$('#playerTitle').textContent=t.title;$('#playerArtist').innerHTML=artistLinksHtml(t.artist||'Локальный файл');$('#playerArtist').title=t.artist||'Локальный файл';syncPlayerFavoriteBtn(state.favorites.includes(t.id));$('#playerCover').innerHTML=t.cover?'':`<span>${art[(t.art||0)%art.length][2]}</span>`;$('#playerCover').style.background=t.cover?`center / cover no-repeat url("${t.cover}")`:`linear-gradient(145deg,${art[(t.art||0)%art.length][0]},#16181c)`;renderNowPlaying(t);updateMediaSession(t);window.dispatchEvent(new CustomEvent('stevsmedia:track-changed',{detail:{track:t}}));}
function inferContextKey(options={}){
  if(options.contextKey)return options.contextKey;
  if(options.playlistId)return `playlist:${options.playlistId}`;
  if($('#page-playlist')?.classList.contains('active')&&openPlaylistId)return `playlist:${openPlaylistId}`;
  if($('#page-artist')?.classList.contains('active')&&openArtistName)return `artist:${openArtistName.toLowerCase()}`;
  if($('#page-album')?.classList.contains('active')&&openAlbumTrackId){const at=trackById(openAlbumTrackId);if(at)return getReleaseContextKey(at);}
  if($('#page-library')?.classList.contains('active')&&state.activeFilter==='favorite')return 'favorites';
  return '';
}
function inferQueueSourceLabel(sourceTracks=[],options={}){
  if(options.sourceLabel)return options.sourceLabel;
  if(options.playlistId){const pl=playlistById(options.playlistId);if(pl?.name)return pl.name;}
  if($('#page-playlist')?.classList.contains('active')&&openPlaylistId){const pl=playlistById(openPlaylistId);if(pl?.name)return pl.name;}
  if($('#page-artist')?.classList.contains('active')&&openArtistName)return `${openArtistName} · Популярное`;
  if($('#page-album')?.classList.contains('active')&&openAlbumTrackId){const at=trackById(openAlbumTrackId);if(at)return at.releaseTitle||at.album||at.title;}
  if($('#page-favorites')?.classList.contains('active'))return 'Любимые треки';
  if($('#page-new')?.classList.contains('active'))return 'Новые релизы';
  const artists=[...new Set(sourceTracks.map(x=>String(x?.artist||'').split(/,\s*/)[0].trim()).filter(Boolean))];
  if(artists.length===1&&sourceTracks.length>1)return `${artists[0]} · Популярное`;
  const albums=[...new Set(sourceTracks.map(x=>x?.releaseTitle||x?.album).filter(Boolean))];
  if(albums.length===1&&sourceTracks.length>1)return albums[0];
  return 'Медиатека StevsMedia';
}
function playOrToggle(id,arr=allTracks()){const t=trackById(id);if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({track:t,action:'play'}))return;if(!isAppOnline()&&!isTrackAvailableOffline(t)){toast(`Нет интернета. Скачай «${t?.title||'трек'}» заранее для офлайн-прослушивания.`);return;}if(window.playbackSyncService?.isRemoteControlling?.()&&activeTrackId===id){window.playbackSyncService.sendRemoteCommand('toggle');return;}if(activeTrackId===id&&audio.src&&!window.playbackSyncService?.isRemoteControlling?.()){if(audio.paused)audio.play().catch(()=>{});else audio.pause();return;}playTrack(id,arr);}
async function tryRecoverAudioPlayback(track,audioEl,expectedToken,reason=''){
  if(!track||!audioEl||expectedToken!==playbackToken)return false;
  if(!isAppOnline()&&!isTrackAvailableOffline(track))return false;
  const stage=Number(audioEl.dataset.streamRetryStage||0);
  // Stage 1: Telegram track cached locally on localhost daemon
  if(stage<1&&track.telegramAudioId){
    const localUrl=`http://127.0.0.1:4380/api/audio/${encodeURIComponent(track.telegramAudioId)}`;
    if(audioEl.currentSrc!==localUrl){
      audioEl.dataset.streamRetryStage='1';
      audioEl.src=localUrl;
      audioEl.load();
      audioEl.play().catch(()=>{});
      return true;
    }
  }
  // Stage 2: FORCE-REFRESH live global aggregator tunnel URL (fixes 30s fallback after tunnel rotation!)
  if(stage<2&&(track.title||track.artist)){
    audioEl.dataset.streamRetryStage='2';
    const staleNow=isStaleTunnelUrl(audioEl.currentSrc||track.src);
    const apiBase=await resolveGlobalMusicApiBase(staleNow||reason.startsWith('onerror'));
    if(expectedToken!==playbackToken)return false;
    if(apiBase){
      refreshRegisteredGlobalTrackUrls(apiBase);
      const streamUrl=buildGlobalStreamUrl({
        id:/^(dz:|it:|au:)/i.test(String(track.id||''))?track.id:'',
        title:track.title,
        artist:track.artist,
        duration:track.duration,
        previewUrl:track.previewUrl||''
      },apiBase,getPreferredStreamFmt());
      if(streamUrl&&streamUrl!==audioEl.currentSrc){
        track.src=streamUrl;
        audioEl.src=streamUrl;
        audioEl.load();
        audioEl.play().catch(()=>{});
        return true;
      }
    }
  }
  // Stage 3: Universal MP3 transcode fallback (works on 100% of browsers & Electron builds even if WebM/MP4 fails!)
  if(stage<3&&(track.title||track.artist)){
    audioEl.dataset.streamRetryStage='3';
    const apiBase=await resolveGlobalMusicApiBase();
    if(expectedToken!==playbackToken)return false;
    if(apiBase){
      const mp3Url=buildGlobalStreamUrl({
        id:/^(dz:|it:|au:)/i.test(String(track.id||''))?track.id:'',
        title:track.title,
        artist:track.artist,
        duration:track.duration,
        previewUrl:track.previewUrl||''
      },apiBase,'mp3');
      if(mp3Url&&mp3Url!==audioEl.currentSrc){
        audioEl.src=mp3Url;
        audioEl.load();
        audioEl.play().catch(()=>{});
        return true;
      }
    }
  }
  // Stage 4: Direct 30s studio preview fallback so user never gets dead silence
  if(stage<4&&track.previewUrl&&/^https?:\/\//i.test(track.previewUrl)&&audioEl.currentSrc!==track.previewUrl){
    audioEl.dataset.streamRetryStage='4';
    audioEl.src=track.previewUrl;
    audioEl.load();
    audioEl.play().catch(()=>{});
    toast('Временно включено 30-сек превью — сервер переподключается…');
    return true;
  }
  return false;
}
function playTrack(id,arr=allTracks(),preserveQueue=false,options={}){const source=options.playlistId?arr.filter(track=>!isTrackHidden(options.playlistId,track.id)):arr,t=source.find(x=>x.id===id)||trackById(id);if(!t)return;if(t.explicit){try{const pf=JSON.parse(localStorage.getItem('stevsmedia-app-prefs-v1')||'{}');if(pf.explicit===false){toast('Трек скрыт настройкой «Контент для взрослых (Explicit)»');return;}}catch{}}if(!options._fromConnect&&typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({track:t,action:'play'}))return;if(!options._fromConnect&&!isAppOnline()&&!isTrackAvailableOffline(t)){audio.pause();syncMainPlayBtn(false);toast(`Нет интернета. Скачай «${t.title}» заранее, чтобы слушать без сети.`);return;}if(!t.objectUrl&&!t.src&&!t.title){toast('Чтобы проиграть файл после перезапуска, добавь его снова с устройства.');return;}if(!options._fromConnect){window.playbackSyncService?.claimLocalPlayback?.();}const myToken=++playbackToken;const chA=$('#audioPlayer'),chB=$('#audioPlayerB');if(chA&&chA!==audio){chA.pause();}if(chB&&chB!==audio){chB.pause();}audio.pause();delete audio.dataset.triedLocalFallback;delete audio.dataset.streamRetryStage;if(!preserveQueue){queue=source.map(x=>x.id);if(!queue.includes(id))queue.unshift(id);queueBase=[...queue];queuePlaylistId=options.playlistId||null;queueSourceLabel=inferQueueSourceLabel(source,options);activeContextKey=inferContextKey(options);manualQueueIds=[];if(shuffleMode===2){const recs=pickSmartTasteTracks(new Set(queue),t,Math.max(8,Math.min(18,Math.ceil(queue.length*0.6))));queue=[id,...[...queue.filter(trackId=>trackId!==id),...recs].sort(()=>Math.random()-.5)];queueIndex=0;}else if(shuffleMode===1){queue=[id,...queue.filter(trackId=>trackId!==id).sort(()=>Math.random()-.5)];queueIndex=0;}else queueIndex=queue.indexOf(id);}else{queueIndex=queue.indexOf(id);const mIdx=manualQueueIds.indexOf(id);if(mIdx>=0)manualQueueIds.splice(mIdx,1);}incrementArtistListeners(t.artist);setCurrentTrack(t);if($('#page-artist').classList.contains('active')&&openArtistName&&String(t.artist||'').split(/,\s*/).includes(openArtistName))renderArtistPage();const startResolvedPlayback=resolvedHref=>{if(myToken!==playbackToken)return;const rate=applyTrackRate(audio,t);if(Number.isFinite(options.startAt)){const seekWhenReady=()=>{if(myToken!==playbackToken)return;applyTrackRate(audio,t);try{const rawTarget=options.startAt*rate;audio.currentTime=Math.max(0,Math.min(rawTarget,Math.max(0,(audio.duration||rawTarget)-.15)));}catch{}options.onReady?.();};audio.addEventListener('loadedmetadata',seekWhenReady,{once:true});}audio.src=resolvedHref;audio.load();applyTrackRate(audio,t);if(t.isGlobal){const nextCandidates=[queue[queueIndex+1],queue[queueIndex+2]].map(nid=>nid?trackById(nid):null).filter(nt=>nt?.isGlobal);nextCandidates.forEach(prefetchGlobalTrackOnce);}let slowLoadHint=null;if(t.isGlobal&&options.autoplay!==false){slowLoadHint=setTimeout(()=>{if(myToken===playbackToken&&audio.readyState<2)toast(`Загружаем студийный трек «${t.title}»…`);},1400);const clearHint=()=>{if(slowLoadHint){clearTimeout(slowLoadHint);slowLoadHint=null;}};audio.addEventListener('canplay',clearHint,{once:true});audio.addEventListener('error',clearHint,{once:true});}if(options.autoplay===false){audio.pause();syncMainPlayBtn(false);if(!options._fromConnect)window.syncPlaybackState?.(true);return;}audio.play().then(()=>{if(slowLoadHint){clearTimeout(slowLoadHint);slowLoadHint=null;}if(myToken!==playbackToken)return;applyTrackRate(audio,t);syncMainPlayBtn(true);if(!options._fromConnect)window.syncPlaybackState?.(true);}).catch(async error=>{if(slowLoadHint){clearTimeout(slowLoadHint);slowLoadHint=null;}if(myToken!==playbackToken||error?.name==='AbortError')return;if(error?.name!=='NotAllowedError'){const recovered=await tryRecoverAudioPlayback(t,audio,myToken,error?.name||'play_catch');if(recovered)return;}console.error('Audio playback failed:',t.id,audio.currentSrc,error);if(snippetSession&&options.playlistId===snippetSession.playlistId)syncSnippetPlayIcon();toast(error?.name==='NotAllowedError'?'Нажми «Play» ещё раз, чтобы разрешить звук здесь.':!isAppOnline()?'Нет интернета. Скачай трек заранее для прослушивания офлайн.':'Не удалось загрузить аудио «'+t.title+'». Проверь доступ к сети.');});};const srcIsStaleTunnel=isStaleTunnelUrl(t.src);const srcIs30sPreview=Boolean(t.isGlobal&&!String(t.id||'').startsWith('au:')&&t.previewUrl&&t.src===t.previewUrl);const needsGlobalWarm=(t.isGlobal||!t.src||/(?:^|\.)\/assets\/audio\//i.test(String(t.src||'')))&&(!t.objectUrl)&&(!_globalApiBase||srcIsStaleTunnel||srcIs30sPreview||!String(t.src||'').includes('/api/music/stream'));if(needsGlobalWarm){void resolveGlobalMusicApiBase(srcIsStaleTunnel).then(apiBase=>{if(myToken!==playbackToken)return;if(apiBase){refreshRegisteredGlobalTrackUrls(apiBase);t.src=buildGlobalStreamUrl(t,apiBase);}const href=t.objectUrl||(t.src?new URL(t.src,document.baseURI).href:'');if(href)startResolvedPlayback(href);else toast('Не удалось открыть аудиопоток для «'+t.title+'».');});}else{startResolvedPlayback(t.objectUrl||new URL(t.src,document.baseURI).href);}}
function row(t,i,options={}){
 const saved=state.favorites.includes(t.id),playing=activeTrackId===t.id,live=playing&&!audio.paused,offline=offlineTrackIds.has(t.id),offlineReady=isTrackAvailableOffline(t),busy=offlineBusyIds.has(t.id),playlistId=options.playlistId||'',hidden=playlistId&&isTrackHidden(playlistId,t.id);
 const palette=art[(t.art||0)%art.length]||art[0],thumbStyle=t.cover?`background-image:url('${esc(t.cover)}')`:`background:radial-gradient(circle at 68% 25%,${palette[1]}aa,transparent 45%),linear-gradient(145deg,${palette[0]},#141519)`;
 const versionBadge=t.versionLabel&&(options.releaseView||t.versionLabel!=='Original')?`<span class="version-pill version-${esc(t.versionLabel.toLowerCase().replace(/\s+/g,'-'))}">${esc(t.versionLabel)}</span>`:'';
 const explicitBadge=t.explicit?'<span class="explicit-pill" title="Explicit">E</span>':'';
 const checkIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 12.5 10 17l8.5-9.5"></path></svg>';
 const plusIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5v11M6.5 12h11"></path></svg>';
 const favoriteAction=`<button type="button" class="row-favorite-circle ${saved?'saved':''}" data-toggle-favorite="${esc(t.id)}" title="${saved?'Убрать из любимых':'Добавить в любимые'}" aria-label="${saved?'Убрать из любимых':'Добавить в любимые'}: ${esc(t.title)}">${saved?checkIcon:plusIcon}</button>`;
 const offlineAction=`<button type="button" class="row-offline-btn ${offline?'is-downloaded':''} ${busy?'is-downloading':''}" data-toggle-offline="${esc(t.id)}" aria-pressed="${offline}" title="${busy?'Скачивание…':offline?'Скачано офлайн · Нажми, чтобы удалить':'Скачать трек для офлайн'}" aria-label="${offline?'Удалить офлайн-копию':'Скачать для офлайн'}: ${esc(t.title)}">${offlineCircleIconSvg(offline)}</button>`;
 const menuBtn=`<button type="button" class="row-more-dots" data-track-menu-open="${esc(t.id)}" data-track-playlist-id="${esc(playlistId)}" aria-label="Другие действия для ${esc(t.title)}" title="Другие действия">${trackActionIcons.menu}</button>`;
 const timeText=t.duration?formatTime(t.duration):(t.style==='Telegram Downloads'?'--:--':'0:00');
 const offCls=offlineReady?'is-offline-ready':'is-online-only';
 if(playlistId){
  const addedText=formatAddedDateLabel(options.addedAt,i);
  return `<div class="track-row spotify-track-row ${playing?'is-playing':''} ${live?'is-audio-playing':''} ${hidden?'playlist-track-hidden':''} ${offCls}" data-row-track-id="${esc(t.id)}"><button class="row-play-left" data-play-track="${esc(t.id)}" aria-label="${live?'Пауза':'Воспроизвести'} ${esc(t.title)}" ${hidden?'aria-disabled="true"':''}><span class="row-number">${i+1}</span><span class="row-play-icon">${live?'Ⅱ':'▶'}</span><span class="row-equalizer" aria-hidden="true"><i></i><i></i><i></i></span></button><div class="row-title-cell"><span class="row-thumb" style="${thumbStyle}">${t.cover?'':palette[2]}</span><div class="row-meta"><b class="row-title-line"><span>${esc(t.title)}</span>${versionBadge}</b><small>${explicitBadge}<span class="row-artist-links">${artistLinksHtml(t.artist||'Локальный файл','artist-link row-artist-link')}</span></small></div></div><span class="row-album">${esc(t.releaseTitle||t.album||'')}</span><span class="row-added-date">${esc(addedText)}</span><div class="row-right-cluster">${offlineAction}${favoriteAction}<span class="row-time">${timeText}</span>${menuBtn}</div></div>`;
 }
 return `<div class="track-row spotify-track-row ${playing?'is-playing':''} ${live?'is-audio-playing':''} ${offCls}" data-row-track-id="${esc(t.id)}"><button class="row-play-left" data-play-track="${esc(t.id)}" aria-label="${live?'Пауза':'Воспроизвести'} ${esc(t.title)}"><span class="row-number">${i+1}</span><span class="row-play-icon">${live?'Ⅱ':'▶'}</span><span class="row-equalizer" aria-hidden="true"><i></i><i></i><i></i></span></button><div class="row-title-cell"><span class="row-thumb" style="${thumbStyle}">${t.cover?'':palette[2]}</span><div class="row-meta"><b class="row-title-line"><span>${esc(t.title)}</span>${versionBadge}</b><small>${explicitBadge}<span class="row-artist-links">${artistLinksHtml(t.artist||'Локальный файл','artist-link row-artist-link')}</span></small></div></div><span class="row-album ${options.plays!==undefined||options.releaseView?'row-play-count':''}">${options.plays!==undefined?formattedMetric(options.plays):esc(t.releaseTitle||t.album||'')}</span><div class="row-right-cluster">${offlineAction}${favoriteAction}<span class="row-time">${timeText}</span>${menuBtn}</div></div>`;
}
function removeFavorite(id){const track=trackById(id);if(!state.favorites.includes(id))return;state.favorites=state.favorites.filter(x=>x!==id);save();renderLibrary();renderPlaylistNav();renderNowPlaying();renderQuickAccess();renderHomeRails();if($('#page-playlist').classList.contains('active'))renderPlaylistDetail();if(activeTrackId===id)syncPlayerFavoriteBtn(false);toast(`«${track?.title||'Трек'}» удалён из любимых`);}
const libraryCategories=[['dark','Тьма'],['rhythm','Ритмы'],['rap','Рэп'],['edm','EDM'],['trap','Трэп'],['aggressive','Агрессия'],['chill','Расслабленность'],['electronic','Электроника'],['hiphop','Хип-хоп'],['gaming','Гейминг'],['sadrap','Грустный рэп'],['funk','Фанк']];
function matchesLibraryStyle(track,style){if(style.startsWith('tag:')){try{return trackTags(track).includes(decodeURIComponent(style.slice(4)));}catch{return false;}}const text=`${track.title||''} ${track.artist||''} ${track.album||''} ${track.style||''}`.toLocaleLowerCase('ru');const rules={dark:/dark|night|evil|doom|black|мрак|тьм|тём|темн|ночн|мрач/i,rhythm:/phonk|funk|montagem|beat|drift|rhythm|ритм|фанк|фонк|бит/i,rap:/\brap\b|рэп|hip.?hop|хип.?хоп/i,edm:/\bedm\b|dance|rave|рейв/i,trap:/\btrap\b|трэп/i,aggressive:/rage|aggress|hard|phonk|metal|жестк|агресс|злост/i,chill:/chill|lo.?fi|ambient|relax|спокой|расслаб|чилл/i,electronic:/electro|electronic|synth|синт|электрон/i,hiphop:/hip.?hop|хип.?хоп|rap|рэп/i,gaming:/game|gaming|ost|soundtrack|игр|саундтрек/i,sadrap:/sad.?rap|emo.?rap|sad|эмо|груст|печаль/i,funk:/funk|фанк/i};return Boolean(rules[style]?.test(text));}
function renderLibraryTags(tracks){const wrap=$('#libraryTagsWrap'),tags=$('#libraryTags');wrap.hidden=!tracks.length;if(!tracks.length){activeLibraryStyle='all';tags.innerHTML='';return;}const preset=libraryCategories.map(([id,label])=>({id,label,count:tracks.filter(t=>matchesLibraryStyle(t,id)).length})).filter(x=>x.count>0),dynamic=[...new Set(tracks.flatMap(trackTags))].map(label=>({id:'tag:'+encodeURIComponent(label),label,count:tracks.filter(t=>trackTags(t).includes(label)).length})).filter(x=>!preset.some(p=>p.label.toLocaleLowerCase('ru')===x.label.toLocaleLowerCase('ru'))),present=[...preset,...dynamic];if(activeLibraryStyle!=='all'&&!present.some(x=>x.id===activeLibraryStyle))activeLibraryStyle='all';tags.innerHTML=`<button class="${activeLibraryStyle==='all'?'selected':''}" data-library-style="all">Все <small>${trackCountLabel(tracks.length)}</small></button>${present.map(x=>`<button class="${activeLibraryStyle===x.id?'selected':''}" data-library-style="${x.id}">${esc(x.label)} <small>${x.count}</small></button>`).join('')}`;requestAnimationFrame(()=>{$('#libraryTagNext').hidden=tags.scrollWidth<=tags.clientWidth+2;});}
document.addEventListener('click',event=>{const button=event.target?.closest?.('[data-remove-favorite]');if(button)removeFavorite(button.dataset.removeFavorite);});
document.addEventListener('click',event=>{const artist=event.target?.closest?.('[data-artist-name]');if(!artist)return;event.preventDefault();event.stopPropagation();openArtist(artist.dataset.artistName);});document.addEventListener('keydown',event=>{const artist=event.target?.closest?.('[data-artist-name]');if(!artist||!['Enter',' '].includes(event.key))return;event.preventDefault();event.stopPropagation();openArtist(artist.dataset.artistName);});
function renderTrackRows(selector,tracks){const box=$(selector);if(!box)return;box.innerHTML=tracks.map(row).join('');$$('[data-play-track]',box).forEach(b=>b.onclick=()=>playOrToggle(b.dataset.playTrack,tracks));$$('[data-add-track]',box).forEach(b=>b.onclick=()=>openAddTrackDialog(b.dataset.addTrack));$$('[data-toggle-favorite]',box).forEach(b=>b.onclick=()=>{toggleFavoriteTrack(b.dataset.toggleFavorite);if(selector==='#releaseGrid')renderCatalog();});$$('[data-download-track]',box).forEach(b=>b.onclick=()=>downloadTrack(b.dataset.downloadTrack));$$('[data-rights-track]',box).forEach(b=>b.onclick=()=>openRightsForTrack(b.dataset.rightsTrack));}
function renderCatalog(){renderTrackRows('#releaseGrid',allTracks());}
async function downloadTrack(id){const t=trackById(id);if(!t)return;let source=t.objectUrl||t.src;if(t.isGlobal&&!t.isLocalUpload){const apiBase=await resolveGlobalMusicApiBase().catch(()=>_globalApiBase||'');if(apiBase){const baseUrl=buildGlobalStreamUrl(t,apiBase);source=baseUrl+(baseUrl.includes('?')?'&':'?')+'download=1';}}if(!source){toast('Файл недоступен. Попробуй включить трек или выбрать файл с устройства.');return;}const safeBase=`${t.artist?t.artist+' - ':''}${t.title||'track'}`.replace(/[^a-z0-9а-яё _-]/gi,'_').slice(0,90);const ext=t.isGlobal?'mp3':((t.name||source).split('.').pop().split(/[?#]/)[0]||'mp3');const a=document.createElement('a');a.href=source;a.download=`${safeBase}.${ext}`;document.body.append(a);a.click();a.remove();toast(`Скачивание: ${t.title}`);}
let libraryMenuTarget=null;
let artistMenuTarget=null;
function closeTrackActionMenu(){const menu=$('#trackActionMenu');menu.hidden=true;menu.innerHTML='';trackMenuTrackId=null;libraryMenuTarget=null;artistMenuTarget=null;}
function openArtistActionMenu(name,tracks,anchor){const menu=$('#trackActionMenu');if(!menu||!anchor)return;trackMenuTrackId=null;libraryMenuTarget=null;artistMenuTarget={name,tracks};const followed=followedArtists().has(name);menu.innerHTML=`<button role="menuitem" data-artist-action="follow">${trackActionIcons.artist}<span>${followed?'Отписаться':'Подписаться'}</span></button><button role="menuitem" data-artist-action="radio">${trackActionIcons.queue}<span>К радио по исполнителю</span></button><button role="menuitem" data-artist-action="about">${trackActionIcons.details}<span>Об исполнителе</span></button><button role="menuitem" data-artist-action="share">${trackActionIcons.share}<span>Поделиться</span></button><button role="menuitem" data-artist-action="report">${trackActionIcons.details}<span>Пожаловаться</span></button>`;menu.hidden=false;const rect=anchor.getBoundingClientRect(),width=menu.offsetWidth||270,height=menu.offsetHeight||220;menu.style.left=`${Math.max(8,Math.min(rect.right-width,innerWidth-width-8))}px`;menu.style.top=`${Math.max(8,Math.min(rect.bottom+6,innerHeight-height-8))}px`;}
const excludedTracksKey='stevsmedia-excluded-tracks-v1';
function getExcludedTracks(){return new Set(safeStoredArray(excludedTracksKey));}
function toggleExcludedTrack(id){
  const t=trackById(id),set=getExcludedTracks(),was=set.has(id);
  was?set.delete(id):set.add(id);
  localStorage.setItem(excludedTracksKey,JSON.stringify([...set]));
  toast(was?`«${t?.title||'Трек'}» возвращён в музыкальные предпочтения`:`«${t?.title||'Трек'}» исключён из музыкальных предпочтений`);
}
async function startTrackRadio(seedTrack){
  if(!seedTrack)return;
  const excluded=getExcludedTracks();
  const seedArtists=String(seedTrack.artist||'').split(/,\s*/).map(s=>s.trim().toLowerCase()).filter(Boolean);
  const pool=allTracks().filter(x=>x.id!==seedTrack.id&&!excluded.has(x.id));
  const localScored=pool.map(x=>{
    let score=Math.random()*2;
    const xArtists=String(x.artist||'').split(/,\s*/).map(s=>s.trim().toLowerCase());
    if(xArtists.some(a=>seedArtists.includes(a)))score+=6;
    if(seedTrack.style&&x.style===seedTrack.style)score+=3;
    return {track:x,score};
  }).sort((a,b)=>b.score-a.score).slice(0,18).map(x=>x.track);
  playTrack(seedTrack.id,[seedTrack,...localScored],false,{sourceLabel:`Радио: ${seedTrack.title}`});
  toast(`Радио по треку «${seedTrack.title}» запущено`);
  if(isAppOnline()){
    const apiBase=await resolveGlobalMusicApiBase();
    if(apiBase){
      try{
        const qs=new URLSearchParams({artist:String(seedTrack.artist||'').split(/,\s*/)[0].trim(),title:seedTrack.title||'',id:seedTrack.id||'',limit:'24'});
        const r=await fetch(`${apiBase}/api/music/similar?${qs.toString()}`);
        if(r.ok){
          const d=await r.json().catch(()=>null);
          const gRadio=(d?.tracks||[]).map(x=>registerGlobalTrack(x,apiBase)).filter(t=>t&&t.id!==seedTrack.id&&!excluded.has(t.id));
          if(gRadio.length&&activeTrackId===seedTrack.id){
            queue=[seedTrack.id,...gRadio.map(t=>t.id)];
            queueBase=[...queue];
            queueIndex=0;
            renderNowPlaying(seedTrack);
            window.drawQueueDrawer?.();
          }
        }
      }catch{}
    }
  }
}
const menuExtraIcons={
  plus:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"></path></svg>',
  exclude:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="m6.2 6.2 11.6 11.6"></path></svg>',
  timer:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7.5"></circle><path d="M12 9.5V13l2.6 1.8M9.5 3h5M12 3v2.5"></path></svg>',
  radio:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="2.2"></circle><path d="M8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.5 5.5a9.2 9.2 0 0 0 0 13M18.5 5.5a9.2 9.2 0 0 1 0 13"></path></svg>',
  shareBox:'<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m0-12-4 4m4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"></path></svg>'
};
function openTrackActionMenu(id,anchor){
  const track=trackById(id),menu=$('#trackActionMenu');if(!track||!menu)return;
  libraryMenuTarget=null;artistMenuTarget=null;trackMenuTrackId=id;
  const saved=state.favorites.includes(id),offline=offlineTrackIds.has(id),excluded=getExcludedTracks().has(id);
  const sleepStatus=window.stevsSleepTimer?.getLabel?.()||'';
  const favThumbIcon=saved
    ? '<span class="menu-fav-badge" aria-hidden="true"></span>'
    : trackActionIcons.favorite;
  menu.innerHTML=`
    <button role="menuitem" data-track-action="playlist">${menuExtraIcons.plus}<span>Добавить в плейлист</span><kbd>P</kbd><i class="menu-chev">▸</i></button>
    <button role="menuitem" data-track-action="favorite">${favThumbIcon}<span>${saved?'Удалить из «Любимые треки»':'Добавить в «Любимые треки»'}</span><kbd>L</kbd></button>
    <button role="menuitem" data-track-action="queue">${trackActionIcons.queue}<span>Добавить в очередь</span><kbd>Q</kbd></button>
    <button role="menuitem" data-track-action="exclude">${menuExtraIcons.exclude}<span>${excluded?'Вернуть в предпочтения':'Исключить из музыкальных предпочтений'}</span></button>
    <div class="menu-sub-wrap" id="sleepTimerSubWrap">
      <button role="menuitem" type="button" data-track-action="sleep-toggle">${menuExtraIcons.timer}<span>Таймер сна${sleepStatus?` · ${esc(sleepStatus)}`:''}</span><i class="menu-chev">▸</i></button>
      <div class="menu-sleep-options" id="menuSleepOptions" hidden>
        ${sleepStatus?'<button type="button" data-sleep-mins="0" class="danger-menu-item"><span>Выключить таймер</span></button>':''}
        <button type="button" data-sleep-mins="5"><span>5 минут</span></button>
        <button type="button" data-sleep-mins="15"><span>15 минут</span></button>
        <button type="button" data-sleep-mins="30"><span>30 минут</span></button>
        <button type="button" data-sleep-mins="45"><span>45 минут</span></button>
        <button type="button" data-sleep-mins="60"><span>1 час</span></button>
        <button type="button" data-sleep-mins="track"><span>В конце трека</span></button>
      </div>
    </div>
    <hr>
    <button role="menuitem" data-track-action="radio">${menuExtraIcons.radio}<span>К радио по треку</span><kbd>R</kbd></button>
    <button role="menuitem" data-track-action="artist">${trackActionIcons.artist}<span>К исполнителю</span><kbd>⌥A</kbd></button>
    <button role="menuitem" data-track-action="album">${trackActionIcons.album}<span>К альбому</span><kbd>A</kbd></button>
    <button role="menuitem" data-track-action="details">${trackActionIcons.details}<span>Посмотреть сведения</span></button>
    <hr>
    <button role="menuitem" data-track-action="offline">${trackActionIcons.offline}<span>${offline?'Удалить офлайн-копию':'Сохранить офлайн'}</span></button>
    <button role="menuitem" data-track-action="download">${trackActionIcons.download}<span>Скачать на устройство</span></button>
    <hr>
    <button role="menuitem" data-track-action="share">${menuExtraIcons.shareBox}<span>Поделиться</span><kbd>S</kbd><i class="menu-chev">▸</i></button>
  `;
  menu.hidden=false;
  const rect=anchor.getBoundingClientRect(),width=menu.offsetWidth||312,height=menu.offsetHeight||440;
  const left=Math.max(8,Math.min(rect.right-width,innerWidth-width-8));
  let top=rect.bottom+6;
  if(top+height>innerHeight-10)top=Math.max(8,rect.top-height-6);
  menu.style.left=`${left}px`;
  menu.style.top=`${top}px`;
}
function openLibraryItemMenu(btn,event){
 const menu=$('#trackActionMenu');if(!menu||!btn)return;
 const pinKey=btn.dataset.pinKey,type=btn.dataset.itemType,name=btn.dataset.tooltipTitle||'Элемент';
 trackMenuTrackId=null;
 libraryMenuTarget={pinKey,type,name,playlistId:btn.dataset.pl||null,releaseId:btn.dataset.sideRelease||null,artistName:btn.dataset.sideArtist||null};
 const pinned=isLibraryItemPinned(pinKey);
 const pinIcon='<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3l5 5-2 2-2.2-.8-3.8 3.8.7 4.3-1.4 1.4-4-4-4.8 4.8-1-1 4.8-4.8-4-4 1.4-1.4 4.3.7L14.8 7 14 4.8z"></path></svg>';
 const trashIcon='<svg class="action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2m-9 0 1 14h8l1-14"></path></svg>';
 const removeLabel=type==='playlist'?'Удалить плейлист':type==='folder'?'Удалить папку':type==='artist'?'Убрать исполнителя':type==='release'?'Убрать релиз':'';
 menu.innerHTML=`<button role="menuitem" data-library-action="pin">${pinIcon}<span>${pinned?'Открепить':'Закрепить'}</span></button>${removeLabel?`<hr><button role="menuitem" class="danger-menu-item" data-library-action="remove">${trashIcon}<span>${removeLabel}</span></button>`:''}`;
 menu.hidden=false;
 const width=menu.offsetWidth||230,height=menu.offsetHeight||110;
 menu.style.left=`${Math.max(8,Math.min(event.clientX,innerWidth-width-8))}px`;
 menu.style.top=`${Math.max(8,Math.min(event.clientY,innerHeight-height-8))}px`;
}
function performLibraryMenuAction(action){
 const target=libraryMenuTarget;closeTrackActionMenu();if(!target)return;
 if(action==='pin'){toggleLibraryItemPin(target.pinKey,target.name);return;}
 if(action==='rights'){openRightsKey();return;}
 if(action==='rename'&&target.playlistId){
  const pl=playlistById(target.playlistId);
  if(pl){
   editingPlaylistId=pl.id;
   createItemKind=pl.kind||'playlist';
   const h=$('#playlistDialog h2');
   if(h)h.textContent=pl.kind==='folder'?'Переименовать папку':'Переименовать плейлист';
   if($('#playlistName'))$('#playlistName').value=pl.name||'';
   $('#playlistDialog')?.showModal();
  }
  return;
 }
 if(action==='remove'){
  if(target.playlistId){const pl=playlistById(target.playlistId);if(pl)togglePlaylistInLibrary(pl);}
  else if(target.releaseId){toggleSavedRelease(target.releaseId);unpinLibraryItem(target.pinKey);}
  else if(target.artistName){toggleArtistFollow(target.artistName);unpinLibraryItem(target.pinKey);}
 }
}
async function performTrackMenuAction(action){const id=trackMenuTrackId,track=trackById(id);if(!track)return;if(action==='sleep-toggle'){const box=$('#menuSleepOptions');if(box){box.hidden=!box.hidden;}return;}closeTrackActionMenu();if(action==='playlist'){openAddTrackDialog(id);return;}if(action==='favorite'){toggleFavoriteTrack(id);if(activeTrackId===id){syncPlayerFavoriteBtn(state.favorites.includes(id));renderNowPlaying(track);}return;}if(action==='queue'){const curPos=activeTrackId?queue.indexOf(activeTrackId):queueIndex;const insertAt=(curPos>=0?curPos+1:queue.length)+manualQueueIds.length;const existingIdx=queue.indexOf(id);if(existingIdx>curPos&&!manualQueueIds.includes(id)){queue.splice(existingIdx,1);}queue.splice(Math.min(insertAt,queue.length),0,id);manualQueueIds.push(id);if(queueIndex<0)queueIndex=0;renderNowPlaying();window.drawQueueDrawer?.();toast(`«${track.title}» добавлен в очередь`);return;}if(action==='exclude'){toggleExcludedTrack(id);return;}if(action==='radio'){startTrackRadio(track);return;}if(action==='offline'){if(offlineTrackIds.has(id))await removeTrackOffline(track);else await saveTrackOffline(track);return;}if(action==='download'){downloadTrack(id);return;}if(action==='artist'){openArtist(String(track.artist||'').split(/,\s*/)[0]);return;}if(action==='album'){openAlbumTrackId=id;setPage('album');return;}if(action==='details'){openRightsForTrack(id);return;}if(action==='share'){const url=location.href.split('#')[0]+`#track-${encodeURIComponent(id)}`;try{if(navigator.share)await navigator.share({title:track.title,text:track.artist||'StevsMedia',url});else{await navigator.clipboard.writeText(url);toast('Ссылка на трек скопирована.');}}catch(error){if(error.name!=='AbortError')toast('Не удалось поделиться ссылкой.');}}}
async function performArtistMenuAction(action){const target=artistMenuTarget;if(!target)return;const {name,tracks}=target;closeTrackActionMenu();if(action==='follow'){toggleArtistFollow(name);return;}if(action==='radio'){if(tracks.length)playTrack(tracks[0].id,tracks);else toast('Для этого исполнителя пока нет треков.');return;}if(action==='about'){openArtistAboutModal(name,tracks);return;}if(action==='share'){const url=`${location.origin}${location.pathname}#artist-${encodeURIComponent(name)}`;try{if(navigator.share)await navigator.share({title:name,text:`${name} — StevsMedia`,url});else{await navigator.clipboard.writeText(url);toast('Ссылка на исполнителя скопирована.');}}catch(error){if(error.name!=='AbortError')toast('Не удалось поделиться ссылкой.');}return;}if(action==='report')toast('Отправка жалоб пока не подключена.');}
document.addEventListener('click',event=>{const opener=event.target.closest('[data-track-menu-open]');if(opener){event.preventDefault();event.stopPropagation();openTrackActionMenu(opener.dataset.trackMenuOpen,opener);return;}const menu=$('#trackActionMenu');if(!menu.hidden){const sleepOpt=event.target.closest('[data-sleep-mins]');if(sleepOpt){event.preventDefault();window.stevsSleepTimer?.set?.(sleepOpt.dataset.sleepMins);closeTrackActionMenu();return;}const libAction=event.target.closest('[data-library-action]');if(libAction){event.preventDefault();performLibraryMenuAction(libAction.dataset.libraryAction);return;}const artistAction=event.target.closest('[data-artist-action]');if(artistAction){event.preventDefault();performArtistMenuAction(artistAction.dataset.artistAction);return;}const action=event.target.closest('[data-track-action]');if(action){event.preventDefault();performTrackMenuAction(action.dataset.trackAction);return;}if(!menu.contains(event.target))closeTrackActionMenu();}});
$('#playlistNav')?.addEventListener('contextmenu',event=>{const btn=event.target.closest('button[data-pin-key]');if(!btn)return;event.preventDefault();event.stopPropagation();openLibraryItemMenu(btn,event);});
document.addEventListener('keydown',event=>{const menu=$('#trackActionMenu');if(event.key==='Escape'){closeTrackActionMenu();return;}if(!menu||menu.hidden||!trackMenuTrackId)return;const k=event.key.toLowerCase();if(k==='p'){event.preventDefault();performTrackMenuAction('playlist');}else if(k==='l'){event.preventDefault();performTrackMenuAction('favorite');}else if(k==='q'){event.preventDefault();performTrackMenuAction('queue');}else if(k==='r'){event.preventDefault();performTrackMenuAction('radio');}else if(k==='a'&&event.altKey){event.preventDefault();performTrackMenuAction('artist');}else if(k==='a'){event.preventDefault();performTrackMenuAction('album');}else if(k==='s'){event.preventDefault();performTrackMenuAction('share');}});
function getVisibleFavoriteTracks(){let tracks=state.favorites.map(trackById).filter(Boolean);if(activeLibraryStyle!=='all')tracks=tracks.filter(t=>matchesLibraryStyle(t,activeLibraryStyle));if(favoriteSort==='alpha')tracks.sort((a,b)=>a.title.localeCompare(b.title,'ru'));else if(favoriteSort==='creator')tracks.sort((a,b)=>(a.artist||'').localeCompare(b.artist||'','ru'));else if(favoriteSort==='duration')tracks.sort((a,b)=>(a.duration||0)-(b.duration||0));return tracks;}
function syncFavoritesButton(){syncAllContextPlayButtons();}
function renderLibrary(){renderQuickAccess();const box=$('#libraryContent'),empty=$('#libraryEmpty'),favoriteTracks=state.favorites.map(trackById).filter(Boolean);renderLibraryTags(favoriteTracks);const list=getVisibleFavoriteTracks();$('#favoriteCount').textContent=trackCountLabel(favoriteTracks.length);$('#libraryTrackSortLabel').textContent=({added:'Недавно добавленные',alpha:'По названию',creator:'По исполнителю',duration:'По длительности'})[favoriteSort];box.dataset.view=favoriteView;$$('[data-track-sort]').forEach(b=>b.classList.toggle('selected',b.dataset.trackSort===favoriteSort));$$('[data-track-view]').forEach(b=>b.classList.toggle('selected',b.dataset.trackView===favoriteView));empty.classList.toggle('hidden',list.length>0);if(!list.length){const title=$('#libraryEmpty h2'),copy=$('#libraryEmpty p');title.textContent=activeLibraryStyle==='all'?'Любимые треки появятся здесь':'В этой категории пока нет любимых треков';copy.textContent=activeLibraryStyle==='all'?'Нажми на «＋» рядом с треком, чтобы сохранить его сюда.':'Попробуй другой жанр или настроение — покажем только сохранённые треки.';}box.innerHTML=list.length?list.map((t,i)=>row(t,i,{favoriteButton:true})).join(''):'';$$('#libraryContent [data-play-track]').forEach(b=>b.onclick=()=>playOrToggle(b.dataset.playTrack,list));$$('#libraryContent [data-add-track]').forEach(b=>b.onclick=()=>openAddTrackDialog(b.dataset.addTrack));$$('#libraryContent [data-toggle-favorite]').forEach(b=>b.onclick=()=>toggleFavoriteTrack(b.dataset.toggleFavorite));$$('#libraryContent [data-download-track]').forEach(b=>b.onclick=()=>downloadTrack(b.dataset.downloadTrack));$$('#libraryContent [data-rights-track]').forEach(b=>b.onclick=()=>openRightsForTrack(b.dataset.rightsTrack));syncFavoritesButton();syncCollectionOfflineBtn($('#downloadFavorites'),list);}
function openAddTrackDialog(id){
 const track=trackById(id);if(!track){toast('Не удалось найти этот трек в медиатеке.');return;}if(track.isGlobal)persistGlobalTrack(track);trackToAdd=id;
 const playlists=state.playlists.filter(playlist=>playlist&&typeof playlist.id==='string');
 if(!playlists.length){toast('Создай плейлист — выбранный трек добавится в него автоматически.');$('#playlistDialog').showModal();$('#playlistName').focus();return;}
 const select=$('#playlistSelect'),confirm=$('#confirmAddTrack'),hint=$('#addTrackHint'),create=$('#addPlaylistFromTrack');
 select.innerHTML=playlists.map(playlist=>{const hasTrack=(Array.isArray(playlist.trackIds)?playlist.trackIds:[]).includes(id);return `<option value="${esc(playlist.id)}" ${hasTrack?'disabled':''}>${esc(playlist.name||'Без названия')}${hasTrack?' · Уже добавлен':''}</option>`;}).join('');
 const available=playlists.find(playlist=>!(Array.isArray(playlist.trackIds)?playlist.trackIds:[]).includes(id));
 if(available)select.value=available.id;
 confirm.disabled=!available;hint.hidden=Boolean(available);hint.textContent=available?'':`Этот трек уже есть во всех ${playlists.length===1?'плейлистах':'плейлистах'}. Создай новый, чтобы добавить ещё одну копию.`;create.hidden=Boolean(available);
 $('#addTrackDialog').showModal();
}
function openRightsForTrack(id){rightsTrackId=id;const t=trackById(id),editor=$('#rightsEditor');editor.hidden=!t;if(!editor.hidden)$('#rightsTypeSelect').value=t.rightsType||'unknown';$('#rightsDialog').showModal();}
function openRightsKey(){rightsTrackId=null;$('#rightsEditor').hidden=true;$('#rightsDialog').showModal();}$('#rightsKeyButtonLibrary').onclick=openRightsKey;$('#saveRights').onclick=e=>{e.preventDefault();const t=state.tracks.find(x=>x.id===rightsTrackId);if(!t)return;t.rightsType=$('#rightsTypeSelect').value;save();$('#rightsDialog').close();renderLibrary();if(activeTrackId===t.id)setCurrentTrack(t);toast('Метка прав сохранена.');};
function cloudHeaders(token=cloudSession?.access_token){return {'apikey':cloudKey,'Authorization':`Bearer ${token||cloudKey}`,'Content-Type':'application/json'};}
async function cloudRequest(path,options={},token=cloudSession?.access_token){if(!cloudConfigured)throw new Error('Сначала добавь ключи Supabase в backend-config.js.');const response=await fetch(`${cloudBase}${path}`,{...options,headers:{...cloudHeaders(token),...(options.headers||{})}});const body=await response.json().catch(()=>null);if(!response.ok)throw new Error(body?.msg||body?.message||body?.error_description||`Ошибка сервера (${response.status})`);return body;}
async function cloudAuth(path,body){const response=await fetch(`${cloudBase}/auth/v1/${path}`,{method:'POST',headers:{apikey:cloudKey,'Content-Type':'application/json'},body:JSON.stringify(body)});const result=await response.json().catch(()=>({}));if(!response.ok)throw new Error(result.msg||result.message||result.error_description||'Не удалось войти.');return result;}
function storeCloudSession(session){if(session&&!session.expires_at&&session.expires_in){session={...session,expires_at:Math.floor(Date.now()/1000)+Number(session.expires_in)};}const prevUid=cloudUser?.id||null;cloudSession=session;cloudUser=session?.user||null;const nextUid=cloudUser?.id||null;const savedTgOwner=localStorage.getItem('stevsmedia-linked-tg-owner-v1')||'';const ecoOn=localStorage.getItem('stevsmedia-eco-connected-v1')==='true';if((!session&&!ecoOn)||(prevUid&&nextUid&&prevUid!==nextUid)||(nextUid&&savedTgOwner&&savedTgOwner!==nextUid)){clearLocalTelegramSyncState();cloudLibraryHydrated=false;lastRemoteLibraryUpdatedAt='';}if(session){localStorage.setItem('stevsmedia-auth-session',JSON.stringify(session));void window.stevsShield?.sealSession?.(session);}else{localStorage.removeItem('stevsmedia-auth-session');void window.stevsShield?.sealSession?.(null);}if(!session){try{refreshAllSyncedViews();}catch{}}window.dispatchEvent(new CustomEvent('stevsmedia:auth-changed',{detail:{session:cloudSession,user:cloudUser}}));}
async function refreshCloudSession(){if(!cloudSession?.refresh_token)return false;try{const session=await cloudAuth('token?grant_type=refresh_token',{refresh_token:cloudSession.refresh_token});storeCloudSession(session);return true;}catch{storeCloudSession(null);return false;}}
async function consumeCloudUrlCallback(){
  if(!cloudConfigured||typeof location==='undefined')return false;
  const rawHash=(location.hash||'').replace(/^#/,'');
  const rawSearch=(location.search||'').replace(/^\?/,'');
  const hp=new URLSearchParams(rawHash);
  const sp=new URLSearchParams(rawSearch);
  const errDesc=hp.get('error_description')||sp.get('error_description')||hp.get('error')||sp.get('error');
  if(errDesc){
    try{history.replaceState(null,'',location.pathname+location.search);}catch{}
    toast(`Ошибка входа: ${errDesc}`);
    return false;
  }
  const accessToken=hp.get('access_token');
  if(!accessToken)return false;
  const refreshToken=hp.get('refresh_token')||'';
  const expiresIn=Number(hp.get('expires_in')||3600);
  try{history.replaceState(null,'',location.pathname+location.search);}catch{}
  try{
    const user=await cloudRequest('/auth/v1/user',{},accessToken);
    if(user&&user.email){
      const session={access_token:accessToken,refresh_token:refreshToken,expires_at:Math.floor(Date.now()/1000)+expiresIn,user};
      storeCloudSession(session);
      window.applySupabaseCloudUser?.(user);
      await loadCloudLibrary();
      return true;
    }
  }catch(err){
    toast(err?.message||'Не удалось завершить вход.');
  }
  return false;
}
async function initializeCloudSession(){
  if(!cloudConfigured)return;
  if(await consumeCloudUrlCallback())return;
  try{
    const saved=JSON.parse(localStorage.getItem('stevsmedia-auth-session')||'null');
    if(!saved){
      if(localStorage.getItem('stevsmedia-eco-connected-v1')==='true'){
        refreshAllSyncedViews();
        void pullLinkedTelegramDownloads();
      }else{
        clearLocalTelegramSyncState();
      }
      return;
    }
    cloudSession=saved;cloudUser=saved.user||null;
    const savedOwner=localStorage.getItem('stevsmedia-linked-tg-owner-v1')||'';
    if(!cloudUser?.id||(savedOwner&&savedOwner!==cloudUser.id)){clearLocalTelegramSyncState();}
    if(Number(saved.expires_at||0)<Math.floor(Date.now()/1000)+90){if(!await refreshCloudSession())return;}
    if(!cloudUser){cloudUser=await cloudRequest('/auth/v1/user');}
    if(cloudUser?.email)window.applySupabaseCloudUser?.(cloudUser,{silent:true});
    void loadCloudLibrary();
  }catch{storeCloudSession(null);}
}
window.stevsCloudAuth={
  get configured(){return Boolean(cloudConfigured);},
  get url(){return cloudBase;},
  get anonKey(){return cloudKey;},
  getSession(){return cloudSession;},
  getUser(){return cloudUser;},
  refreshSession(){return refreshCloudSession();},
  async fetchSettings(){
    if(!cloudConfigured)return null;
    const r=await fetch(`${cloudBase}/auth/v1/settings`,{headers:{apikey:cloudKey}});
    return r.ok?r.json():null;
  },
  async sendEmailOtp(email,redirectTo){
    const body={email:String(email||'').trim().toLowerCase(),create_user:true};
    const headers={apikey:cloudKey,'Content-Type':'application/json'};
    const url=redirectTo?`${cloudBase}/auth/v1/otp?redirect_to=${encodeURIComponent(redirectTo)}`:`${cloudBase}/auth/v1/otp`;
    const response=await fetch(url,{method:'POST',headers,body:JSON.stringify(body)});
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(result.msg||result.message||result.error_description||'Не удалось отправить письмо на почту.');
    return result;
  },
  async verifyEmailOtp(email,token){
    const cleanEmail=String(email||'').trim().toLowerCase();
    const cleanToken=String(token||'').replace(/\s+/g,'').trim();
    let res=null,lastErr=null;
    for(const type of ['email','magiclink','signup']){
      try{
        res=await cloudAuth('verify',{email:cleanEmail,token:cleanToken,type});
        if(res?.access_token)break;
      }catch(err){lastErr=err;}
    }
    if(res?.access_token){
      storeCloudSession(res);
      const user=res.user||await cloudRequest('/auth/v1/user',{},res.access_token);
      if(user)storeCloudSession({...res,user});
      await loadCloudLibrary();
      return {session:cloudSession,user};
    }
    throw lastErr||new Error('Код не подошёл или устарел. Попробуй снова.');
  },
  async updateUserName(fullName){
    if(!cloudConfigured||!cloudSession?.access_token)return null;
    const clean=String(fullName||'').trim().slice(0,48);
    if(!clean)return null;
    return cloudRequest('/auth/v1/user',{method:'PUT',body:JSON.stringify({data:{full_name:clean,display_name:clean}})});
  },
  async signInPassword(email,password){
    const res=await cloudAuth('token?grant_type=password',{email:String(email||'').trim().toLowerCase(),password});
    if(res?.access_token){
      storeCloudSession(res);
      await loadCloudLibrary();
      return {session:cloudSession,user:res.user||cloudUser};
    }
    throw new Error('Неверный e-mail или пароль.');
  },
  async signUpPassword(email,password,name,redirectTo){
    const url=redirectTo?`${cloudBase}/auth/v1/signup?redirect_to=${encodeURIComponent(redirectTo)}`:`${cloudBase}/auth/v1/signup`;
    const response=await fetch(url,{method:'POST',headers:{apikey:cloudKey,'Content-Type':'application/json'},body:JSON.stringify({email:String(email||'').trim().toLowerCase(),password,data:{full_name:name||''}})});
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(result.msg||result.message||result.error_description||'Не удалось создать аккаунт.');
    if(result?.access_token){
      storeCloudSession(result);
      await loadCloudLibrary();
    }
    return result;
  },
  storeSession(session){storeCloudSession(session);},
  loadLibrary(){return loadCloudLibrary();},
  signOut(){storeCloudSession(null);}
};
const syncTombstonesKey='stevsmedia-sync-tombstones-v1';
let cloudLibraryHydrated=false,cloudLibraryPullInFlight=false,lastRemoteLibraryUpdatedAt='',lastLocalLibraryPushAt=0,cloudLibraryPollTimer=null;

function getSyncTombstones(){
  try{
    const raw=JSON.parse(localStorage.getItem(syncTombstonesKey)||'{}');
    return {
      playlists:raw?.playlists&&typeof raw.playlists==='object'?raw.playlists:{},
      favorites:raw?.favorites&&typeof raw.favorites==='object'?raw.favorites:{},
      artists:raw?.artists&&typeof raw.artists==='object'?raw.artists:{},
      releases:raw?.releases&&typeof raw.releases==='object'?raw.releases:{}
    };
  }catch{return {playlists:{},favorites:{},artists:{},releases:{}};}
}
function saveSyncTombstones(t){
  const cutoff=Date.now()-90*86400000;
  const clean={playlists:{},favorites:{},artists:{},releases:{}};
  ['playlists','favorites','artists','releases'].forEach(k=>{
    Object.entries(t?.[k]||{}).forEach(([id,ts])=>{if(Number(ts)>cutoff)clean[k][id]=Number(ts);});
  });
  try{localStorage.setItem(syncTombstonesKey,JSON.stringify(clean));}catch{}
  return clean;
}
function markSyncDeleted(bucket,key){
  if(!key)return;
  const t=getSyncTombstones();
  if(!t[bucket])t[bucket]={};
  t[bucket][String(key)]=Date.now();
  saveSyncTombstones(t);
}
function clearSyncDeleted(bucket,key){
  if(!key)return;
  const t=getSyncTombstones();
  if(t[bucket]&&Object.prototype.hasOwnProperty.call(t[bucket],String(key))){
    delete t[bucket][String(key)];
    saveSyncTombstones(t);
  }
}
function mergeTombstoneMaps(a,b){
  const out={playlists:{},favorites:{},artists:{},releases:{}};
  ['playlists','favorites','artists','releases'].forEach(k=>{
    const keys=new Set([...Object.keys(a?.[k]||{}),...Object.keys(b?.[k]||{})]);
    keys.forEach(id=>{out[k][id]=Math.max(Number(a?.[k]?.[id]||0),Number(b?.[k]?.[id]||0));});
  });
  return out;
}
function saveLocalStateOnly(){
  localStorage.setItem(stateKey,JSON.stringify({tracks:state.tracks.map(({objectUrl,...t})=>t),playlists:state.playlists,favorites:state.favorites}));
}
function buildCloudSyncMeta(){
  const savedRelIds=getSavedReleases();
  const savedRelKeys=[...new Set(savedRelIds.map(id=>{
    const tr=trackById(id);
    if(!tr)return '';
    return tr.releaseKey||`${String(tr.artist||'').split(/,\s*/)[0].toLowerCase()}::${String(tr.releaseTitle||tr.album||tr.title).toLowerCase()}`;
  }).filter(Boolean))];
  return {
    id:CLOUD_SYNC_META_ID,
    kind:'__sync_meta__',
    name:'__sync_meta__',
    trackIds:[],
    v:2,
    followedArtists:[...followedArtists()],
    savedReleases:savedRelIds,
    savedReleaseKeys:savedRelKeys,
    pinnedKeys:[...getPinnedLibraryKeys()],
    hiddenTracks:getHiddenTracks(),
    weeklySaved:isWeeklySaved(),
    radarSaved:isRadarSaved(),
    telegramSaved:isTelegramSaved(),
    ecoConnected:localStorage.getItem('stevsmedia-eco-connected-v1')==='true',
    telegramUser:(()=>{try{const l=JSON.parse(localStorage.getItem('stevsmedia-linked-tg-v1')||'null');return l&&l.id?l:null;}catch{return null;}})(),
    telegramDownloads:isTelegramAccountLinked()?getTelegramDownloads().slice(0,150):[],
    botApiUrl:getTelegramBotApiUrl(),
    profileAvatar:(()=>{try{const p=JSON.parse(localStorage.getItem('stevsmedia-user-profile-v1')||'{}');return typeof p.avatar==='string'?p.avatar:'';}catch{return '';}})(),
    profileDisplayName:(()=>{try{const p=JSON.parse(localStorage.getItem('stevsmedia-user-profile-v1')||'{}');return typeof p.username==='string'?p.username:'';}catch{return '';}})(),
    tombstones:getSyncTombstones(),
    updatedAt:Date.now()
  };
}
function buildCloudPlaylistsPayload(){
  const visible=state.playlists.filter(p=>p&&typeof p==='object'&&p.id!==CLOUD_SYNC_META_ID&&p.kind!=='__sync_meta__');
  return [...visible,buildCloudSyncMeta()];
}
function refreshAllSyncedViews(){
  renderPlaylistNav();
  renderLibrary();
  renderQuickAccess();
  renderQuick();
  renderHomeRails();
  renderWeeklyDiscoveriesCard();
  if($('#page-playlist')?.classList.contains('active'))renderPlaylistDetail();
  if($('#page-artist')?.classList.contains('active'))renderArtistPage();
  if($('#page-album')?.classList.contains('active'))renderAlbumDetail();
  if($('#page-discography')?.classList.contains('active'))renderArtistDiscographyPage();
  if($('#page-profile')?.classList.contains('active'))window.renderProfilePage?.();
  if($('#profileDialog')?.open)window.stevsRefreshAuthModal?.();
}
function resolveReleaseIdsFromKeys(keys=[]){
  if(!Array.isArray(keys)||!keys.length)return [];
  const keySet=new Set(keys.map(k=>String(k||'').toLowerCase()));
  const out=[];
  const seen=new Set();
  for(const tr of allTracks()){
    const rk=String(tr.releaseKey||`${String(tr.artist||'').split(/,\s*/)[0].toLowerCase()}::${String(tr.releaseTitle||tr.album||tr.title).toLowerCase()}`).toLowerCase();
    if(keySet.has(rk)&&!seen.has(rk)){
      seen.add(rk);
      out.push(tr.id);
    }
  }
  return out;
}
async function pushCloudLibraryNow(){
  if(!cloudUser||!cloudSession||!cloudConfigured||!cloudLibraryHydrated)return false;
  try{
    if(Number(cloudSession.expires_at||0)<Math.floor(Date.now()/1000)+90&&!await refreshCloudSession())return false;
    const nowIso=new Date().toISOString();
    lastLocalLibraryPushAt=Date.now();
    await cloudRequest('/rest/v1/user_library?on_conflict=user_id',{
      method:'POST',
      headers:{Prefer:'resolution=merge-duplicates,return=minimal'},
      body:JSON.stringify({
        user_id:cloudUser.id,
        favorites:state.favorites,
        playlists:buildCloudPlaylistsPayload(),
        updated_at:nowIso
      })
    });
    lastRemoteLibraryUpdatedAt=nowIso;
    accountMessage='Медиатека и подписки синхронизированы.';
    return true;
  }catch(error){
    accountMessage=error.message;
    return false;
  }
}
async function loadCloudLibrary(opts={}){
  const isInitial=opts.initial!==false;
  if(!cloudUser||!cloudSession||!cloudConfigured||cloudLibraryPullInFlight)return;
  cloudLibraryPullInFlight=true;
  try{
    if(Number(cloudSession.expires_at||0)<Math.floor(Date.now()/1000)+90&&!await refreshCloudSession())return;
    const rows=await cloudRequest(`/rest/v1/user_library?select=favorites,playlists,updated_at&user_id=eq.${encodeURIComponent(cloudUser.id)}`);
    const remote=rows?.[0]||null;
    const remoteUpdatedAt=String(remote?.updated_at||'');
    const remoteUpdatedMs=remoteUpdatedAt?Date.parse(remoteUpdatedAt)||0:0;

    if(!isInitial){
      if(!remote||!remoteUpdatedAt||remoteUpdatedAt===lastRemoteLibraryUpdatedAt)return;
      if(lastLocalLibraryPushAt&&remoteUpdatedMs&&remoteUpdatedMs<=lastLocalLibraryPushAt+400)return;
    }

    const rawRemotePlaylists=Array.isArray(remote?.playlists)?remote.playlists:[];
    const remoteMeta=rawRemotePlaylists.find(p=>p&&typeof p==='object'&&(p.id===CLOUD_SYNC_META_ID||p.kind==='__sync_meta__'))||null;
    const realRemotePlaylists=rawRemotePlaylists.filter(p=>p&&typeof p==='object'&&p.id!==CLOUD_SYNC_META_ID&&p.kind!=='__sync_meta__');
    const remoteFavs=Array.isArray(remote?.favorites)?remote.favorites:[];

    const localTomb=getSyncTombstones();
    const remoteTomb=remoteMeta?.tombstones||{};
    const mergedTomb=saveSyncTombstones(mergeTombstoneMaps(localTomb,remoteTomb));

    const localFollowed=[...followedArtists()];
    const localReleases=getSavedReleases();
    const localPins=[...getPinnedLibraryKeys()];
    const localHidden=getHiddenTracks();

    let needsPushBack=false;

    if(!remote){
      needsPushBack=true;
    }else if(!isInitial){
      state.favorites=[...new Set(remoteFavs.filter(id=>!isRemovedBuiltinId(id)))];
      state.playlists=realRemotePlaylists.map(p=>({...p,trackIds:[...new Set((Array.isArray(p.trackIds)?p.trackIds:[]).filter(id=>!isRemovedBuiltinId(id)))]}));
      if(remoteMeta){
        if(Array.isArray(remoteMeta.followedArtists))localStorage.setItem(followedArtistsKey,JSON.stringify([...new Set(remoteMeta.followedArtists)]));
        const remRelIds=[...new Set([...(Array.isArray(remoteMeta.savedReleases)?remoteMeta.savedReleases:[]),...resolveReleaseIdsFromKeys(remoteMeta.savedReleaseKeys)])];
        localStorage.setItem(savedReleasesKey,JSON.stringify(remRelIds));
        if(Array.isArray(remoteMeta.pinnedKeys))localStorage.setItem(pinnedLibraryKey,JSON.stringify([...new Set(remoteMeta.pinnedKeys)]));
        if(remoteMeta.hiddenTracks&&typeof remoteMeta.hiddenTracks==='object')localStorage.setItem(hiddenTracksKey,JSON.stringify(remoteMeta.hiddenTracks));
        if(typeof remoteMeta.weeklySaved==='boolean')localStorage.setItem(weeklySavedKey,String(remoteMeta.weeklySaved));
        if(typeof remoteMeta.radarSaved==='boolean')localStorage.setItem(radarSavedKey,String(remoteMeta.radarSaved));
        if(typeof remoteMeta.telegramSaved==='boolean')localStorage.setItem(telegramSavedKey,String(remoteMeta.telegramSaved));
        if(remoteMeta.botApiUrl&&/^https?:\/\//i.test(remoteMeta.botApiUrl)){
          localStorage.setItem('stevsmedia-tg-api-url-v1',remoteMeta.botApiUrl.replace(/\/+$/,''));
        }
        if(Array.isArray(remoteMeta.telegramDownloads)&&remoteMeta.telegramDownloads.length){
          localStorage.setItem(telegramDownloadsKey,JSON.stringify(remoteMeta.telegramDownloads.slice(0,200)));
        }
        if(remoteMeta.telegramUser?.id){
          localStorage.setItem('stevsmedia-linked-tg-v1',JSON.stringify(remoteMeta.telegramUser));
        }
        if(remoteMeta.profileAvatar&&/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(remoteMeta.profileAvatar)){
          try{
            const p=JSON.parse(localStorage.getItem('stevsmedia-user-profile-v1')||'{}');
            if(p.avatar!==remoteMeta.profileAvatar){
              p.avatar=remoteMeta.profileAvatar;
              if(remoteMeta.profileDisplayName)p.username=remoteMeta.profileDisplayName;
              localStorage.setItem('stevsmedia-user-profile-v1',JSON.stringify(p));
              window.dispatchEvent(new CustomEvent('stevsmedia:profile-synced'));
            }
          }catch{}
        }
      }
      saveLocalStateOnly();
    }else{
      const delFav=mergedTomb.favorites||{};
      const delPl=mergedTomb.playlists||{};
      const delArt=mergedTomb.artists||{};
      const delRel=mergedTomb.releases||{};

      const mergedFavs=[...new Set([...state.favorites,...remoteFavs])].filter(id=>!isRemovedBuiltinId(id)&&!delFav[id]);
      const plMap=new Map();
      [...realRemotePlaylists,...state.playlists].forEach(p=>{
        if(!p||typeof p.id!=='string'||delPl[p.id])return;
        const prev=plMap.get(p.id);
        plMap.set(p.id,prev?{...prev,...p,trackIds:[...new Set([...(prev.trackIds||[]),...(p.trackIds||[])])]}:{...p,trackIds:[...new Set(Array.isArray(p.trackIds)?p.trackIds:[])]});
      });
      const mergedPlaylists=[...plMap.values()];

      const remoteFollowed=Array.isArray(remoteMeta?.followedArtists)?remoteMeta.followedArtists:[];
      const mergedFollowed=[...new Set([...localFollowed,...remoteFollowed])].filter(a=>a&&!delArt[a]);

      const remoteRelIds=[...new Set([...(Array.isArray(remoteMeta?.savedReleases)?remoteMeta.savedReleases:[]),...resolveReleaseIdsFromKeys(remoteMeta?.savedReleaseKeys)])];
      const mergedReleases=[...new Set([...localReleases,...remoteRelIds])].filter(id=>{
        if(!id||delRel[id])return false;
        const tr=trackById(id);
        return !(tr?.releaseKey&&delRel[tr.releaseKey]);
      });

      const remotePins=Array.isArray(remoteMeta?.pinnedKeys)?remoteMeta.pinnedKeys:[];
      const mergedPins=[...new Set([...localPins,...remotePins])];

      const mergedHidden={...localHidden};
      if(remoteMeta?.hiddenTracks&&typeof remoteMeta.hiddenTracks==='object'){
        Object.entries(remoteMeta.hiddenTracks).forEach(([pid,ids])=>{
          mergedHidden[pid]=[...new Set([...(mergedHidden[pid]||[]),...(Array.isArray(ids)?ids:[])])];
        });
      }

      state.favorites=mergedFavs;
      state.playlists=mergedPlaylists;
      saveLocalStateOnly();
      localStorage.setItem(followedArtistsKey,JSON.stringify(mergedFollowed));
      localStorage.setItem(savedReleasesKey,JSON.stringify(mergedReleases));
      localStorage.setItem(pinnedLibraryKey,JSON.stringify(mergedPins));
      localStorage.setItem(hiddenTracksKey,JSON.stringify(mergedHidden));

      if(typeof remoteMeta?.weeklySaved==='boolean'&&localStorage.getItem(weeklySavedKey)===null){
        localStorage.setItem(weeklySavedKey,String(remoteMeta.weeklySaved));
      }else if(typeof remoteMeta?.weeklySaved==='boolean'&&remoteMeta.weeklySaved){
        localStorage.setItem(weeklySavedKey,'true');
      }
      if(typeof remoteMeta?.radarSaved==='boolean'&&localStorage.getItem(radarSavedKey)===null){
        localStorage.setItem(radarSavedKey,String(remoteMeta.radarSaved));
      }
      if(typeof remoteMeta?.telegramSaved==='boolean'&&localStorage.getItem(telegramSavedKey)===null){
        localStorage.setItem(telegramSavedKey,String(remoteMeta.telegramSaved));
      }
      if(remoteMeta?.botApiUrl&&/^https?:\/\//i.test(remoteMeta.botApiUrl)){
        localStorage.setItem('stevsmedia-tg-api-url-v1',remoteMeta.botApiUrl.replace(/\/+$/,''));
      }
      if(Array.isArray(remoteMeta?.telegramDownloads)&&remoteMeta.telegramDownloads.length){
        const curTg=getTelegramDownloads();
        const tgMap=new Map();
        [...remoteMeta.telegramDownloads,...curTg].forEach(d=>{
          if(!d||typeof d!=='object')return;
          const key=d.catalogId||d.id;
          if(key&&!tgMap.has(key))tgMap.set(key,d);
        });
        localStorage.setItem(telegramDownloadsKey,JSON.stringify([...tgMap.values()].slice(0,200)));
      }
      if(remoteMeta?.telegramUser?.id){
        localStorage.setItem('stevsmedia-linked-tg-v1',JSON.stringify(remoteMeta.telegramUser));
      }
      if(remoteMeta?.profileAvatar&&/^data:image\/(jpeg|jpg|png|webp);base64,/i.test(remoteMeta.profileAvatar)){
        try{
          const p=JSON.parse(localStorage.getItem('stevsmedia-user-profile-v1')||'{}');
          if(p.avatar!==remoteMeta.profileAvatar){
            p.avatar=remoteMeta.profileAvatar;
            if(remoteMeta.profileDisplayName)p.username=remoteMeta.profileDisplayName;
            localStorage.setItem('stevsmedia-user-profile-v1',JSON.stringify(p));
            window.dispatchEvent(new CustomEvent('stevsmedia:profile-synced'));
          }
        }catch{}
      }

      const sig=(arr)=>[...arr].sort().join('|');
      if(!remoteMeta
        || sig(mergedFavs)!==sig(remoteFavs)
        || mergedPlaylists.length!==realRemotePlaylists.length
        || sig(mergedFollowed)!==sig(remoteFollowed)
        || sig(mergedReleases)!==sig(remoteRelIds)
        || sig(mergedPins)!==sig(remotePins)){
        needsPushBack=true;
      }
    }

    cloudLibraryHydrated=true;
    if(remoteUpdatedAt)lastRemoteLibraryUpdatedAt=remoteUpdatedAt;
    accountMessage='Медиатека и подписки синхронизированы.';
    refreshAllSyncedViews();
    if(isTelegramAccountLinked()){
      void pullLinkedTelegramDownloads();
    }

    if(needsPushBack){
      await pushCloudLibraryNow();
    }
    startCloudLibraryAutoSync();
  }catch(error){
    accountMessage=error.message;
  }finally{
    cloudLibraryPullInFlight=false;
  }
}
function startCloudLibraryAutoSync(){
  if(cloudLibraryPollTimer)return;
  cloudLibraryPollTimer=setInterval(()=>{
    if(!cloudUser||!cloudSession||!cloudConfigured||!cloudLibraryHydrated)return;
    if(typeof document!=='undefined'&&document.visibilityState==='hidden')return;
    if(typeof navigator!=='undefined'&&navigator.onLine===false)return;
    void loadCloudLibrary({initial:false});
  },10000);
}
window.addEventListener('focus',()=>{
  if(cloudUser&&cloudSession&&cloudLibraryHydrated)void loadCloudLibrary({initial:false});
});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible'&&cloudUser&&cloudSession&&cloudLibraryHydrated){
    void loadCloudLibrary({initial:false});
  }
});
window.addEventListener('online',()=>{
  if(cloudUser&&cloudSession&&cloudLibraryHydrated)void loadCloudLibrary({initial:false});
});
function scheduleCloudSave(){
  if(!cloudUser||!cloudSession||!cloudConfigured||!cloudLibraryHydrated)return;
  clearTimeout(cloudSaveTimer);
  cloudSaveTimer=setTimeout(()=>{void pushCloudLibraryNow();},550);
}
function renderAccount(){
  if(typeof window.stevsRefreshAuthModal==='function'){window.stevsRefreshAuthModal();return;}
  if(typeof window.openAuthModal==='function'){window.openAuthModal('signin');return;}
}
if(!$('#profileButton').onclick)$('#profileButton').onclick=()=>window.openAuthModal?.('signin');
$('#closeAccount')?.addEventListener('click',()=>$('#profileDialog')?.close());
$('#localModeButton')?.addEventListener('click',()=>toast('Звук воспроизводится на этом устройстве.'));

$$('.filter-chip').forEach(b=>b.onclick=()=>{$$('.filter-chip').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');state.activeFilter=b.dataset.filter;if(state.activeFilter!=='all'){activeLibraryStyle='all';$$('.library-tags button').forEach(x=>x.classList.toggle('selected',x.dataset.libraryStyle==='all'));}renderLibrary();});
$('#libraryTags').addEventListener('click',e=>{const button=e.target.closest('[data-library-style]');if(!button)return;activeLibraryStyle=button.dataset.libraryStyle;renderLibrary();});$('#libraryTagNext').onclick=()=>$('#libraryTags').scrollBy({left:420,behavior:'smooth'});
$('#libraryTrackSort').onclick=()=>{const menu=$('#libraryTrackMenu');menu.hidden=!menu.hidden;$('#libraryTrackSort').setAttribute('aria-expanded',String(!menu.hidden));};
$('#libraryTrackMenu').querySelectorAll('[data-track-sort]').forEach(b=>b.onclick=()=>{favoriteSort=b.dataset.trackSort;$('#libraryTrackMenu').hidden=true;$('#libraryTrackSort').setAttribute('aria-expanded','false');renderLibrary();});
$('#libraryTrackMenu').querySelectorAll('[data-track-view]').forEach(b=>b.onclick=()=>{favoriteView=b.dataset.trackView;$('#libraryTrackMenu').hidden=true;$('#libraryTrackSort').setAttribute('aria-expanded','false');renderLibrary();});

document.addEventListener('click',e=>{if(!e.target.closest('#libraryTrackMenu')&&!e.target.closest('#libraryTrackSort')){$('#libraryTrackMenu').hidden=true;$('#libraryTrackSort').setAttribute('aria-expanded','false');}});
$$('[data-playlist]').forEach(b=>b.onclick=()=>playTrack(allTracks()[0].id));
let homeActiveTab='all';

function isYearRecapPillAllowed(){
  if(!isUserAuthedForViews())return false;
  const now=new Date();
  const inSeason=typeof window.isYearRecapSeasonActive==='function'
    ? window.isYearRecapSeasonActive(now)
    : (now.getMonth()===11);
  const enabled=typeof window.stevsIsRecapEnabled==='function'?window.stevsIsRecapEnabled():true;
  return inSeason&&enabled;
}
window.stevsRefreshGuestViews=()=>{
  renderPlaylistNav();
  renderQuick();
  renderQuickAccess();
  syncHomeRecapPillVisibility();
};
$('#welcomeExploreArtists')?.addEventListener('click',()=>{
  setPage('browse');
});

function renderHomeNewYearBanner(){
  const banner=$('#homeNewYearBanner');
  if(!banner)return;
  const visible=isYearRecapPillAllowed()&&homeActiveTab!=='recap';
  banner.hidden=!visible;
  if(!visible)return;
  const stats=typeof window.stevsGetYearRecapStats==='function'?window.stevsGetYearRecapStats():null;
  const year=stats?.year||(typeof window.getYearRecapTargetYear==='function'?window.getYearRecapTargetYear():new Date().getFullYear());
  const tgCount=getTelegramDownloads().length;
  const titleEl=$('#homeNyBannerTitle');
  const subEl=$('#homeNyBannerSub');
  const kickerEl=$('#homeNyBannerKicker');
  if(kickerEl)kickerEl.textContent=`ИТОГИ ${year} · STEVSMEDIA`;
  if(titleEl)titleEl.textContent='Итоги Нового года';
  if(subEl){
    const parts=[];
    if(stats&&!stats.isEmpty&&stats.topArtist?.name)parts.push(`Артист #1: ${stats.topArtist.name}`);
    if(stats&&!stats.isEmpty&&stats.totalMinutes)parts.push(`${stats.totalMinutes} мин`);
    if(tgCount>0)parts.push(`Скачано в Telegram: ${tgCount}`);
    subEl.textContent=parts.length?parts.join(' · '):`Твои главные треки, любимые артисты и музыкальный вайб ${year} года`;
  }
  const btn=$('#homeNyBannerBtn');
  if(btn)btn.onclick=()=>window.openRecapStory?.('year');
}

function renderHomeYearRecapHub(){
  const hub=$('#homeYearRecapHub');
  if(!hub)return;
  const stats=typeof window.stevsGetYearRecapStats==='function'?window.stevsGetYearRecapStats():null;
  const year=stats?.year||(typeof window.getYearRecapTargetYear==='function'?window.getYearRecapTargetYear():new Date().getFullYear());
  const topArtistName=stats?.topArtist?.name||'QMIIR';
  const topArtistTracks=allTracks().filter(t=>artistMatchesTrack(topArtistName,t));
  const topArtistProf=getArtistProfileData(topArtistName,topArtistTracks);
  const topArtImg=stats?.topTrack?.track?.cover||topArtistProf?.avatar||releaseRadarCover;
  const radarPl=buildReleaseRadarPlaylist();
  const weeklyPl=buildWeeklyDiscoveriesPlaylist();

  hub.innerHTML=`
    <div class="recap-hub-tiles">
      <button type="button" class="recap-hub-tile is-featured" id="hubOpenRecapStory">
        <span class="recap-hub-tile-art recap-hub-art-aurora" aria-hidden="true"><span>${year}</span></span>
        <span class="recap-hub-tile-label"><b>Твои итоги года</b><small>Персональная подборка</small></span>
      </button>
      <button type="button" class="recap-hub-tile" data-hub-open="playlist:curated:top-year">
        <span class="recap-hub-tile-art" style="background-image:url('${esc(topArtImg)}')"></span>
        <span class="recap-hub-tile-label"><b>Твой топ треков — ${year}</b><small>Плейлист · топ года</small></span>
      </button>
      <button type="button" class="recap-hub-tile" data-hub-open="artist:${esc(topArtistName)}">
        <span class="recap-hub-tile-art" style="background-image:url('${esc(topArtistProf?.avatar||topArtImg)}')"></span>
        <span class="recap-hub-tile-label"><b>Топ артист: ${esc(topArtistName)}</b><small>Исполнитель года</small></span>
      </button>
      <button type="button" class="recap-hub-tile" data-hub-open="playlist:${releaseRadarId}">
        <span class="recap-hub-tile-art" style="background-image:url('${esc(releaseRadarCover)}')"></span>
        <span class="recap-hub-tile-label"><b>Радар новинок</b><small>${radarPl.trackIds.length} треков · по средам</small></span>
      </button>
      <button type="button" class="recap-hub-tile" data-hub-open="playlist:${weeklyDiscoveriesId}">
        <span class="recap-hub-tile-art" style="background-image:url('${esc(weeklyDiscoveriesCover)}')"></span>
        <span class="recap-hub-tile-label"><b>Открытия недели</b><small>${weeklyPl.trackIds.length} треков · по пн</small></span>
      </button>
    </div>

    <div class="recap-hub-hero" id="hubLaunchHero" role="button" tabindex="0" aria-label="Открыть Итоги ${year}">
      <div class="recap-hub-hero-bg" aria-hidden="true"></div>
      <div class="recap-hub-hero-content">
        <span class="recap-hub-kicker">STEVSMEDIA · ИТОГИ НОВОГО ГОДА</span>
        <h2>ЭТО ТВОЙ ${year}</h2>
        <p>Вспомни, как звучал твой год${stats&&!stats.isEmpty?` · ${stats.totalMinutes} мин прослушивания · Артист #1: ${esc(topArtistName)}`:''}</p>
        <button type="button" class="recap-hub-cta" id="hubLaunchRecapBtn">Поехали!</button>
      </div>
    </div>`;

  const launch=()=>window.openRecapStory?.('year');
  $('#hubOpenRecapStory')?.addEventListener('click',launch);
  $('#hubLaunchRecapBtn')?.addEventListener('click',e=>{e.stopPropagation();launch();});
  $('#hubLaunchHero')?.addEventListener('click',launch);
  $('#hubLaunchHero')?.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();launch();}});
  hub.querySelectorAll('[data-hub-open]').forEach(btn=>{
    btn.onclick=()=>openHomeTarget(btn.dataset.hubOpen);
  });
}

function openHomeTarget(target){
  if(!target)return;
  if(target.startsWith('playlist:')){
    openPlaylistId=target.slice('playlist:'.length);
    setPage('playlist');
    return;
  }
  if(target.startsWith('artist:')){
    openArtist(target.slice('artist:'.length));
    return;
  }
  if(target.startsWith('page:')){
    setPage(target.slice('page:'.length));
  }
}

function setHomeTab(tab){
  const allowedTab=(tab==='recap'&&!isYearRecapPillAllowed())?'all':(tab||'all');
  homeActiveTab=allowedTab;
  $$('[data-home-tab]').forEach(btn=>{
    const active=btn.dataset.homeTab===homeActiveTab;
    btn.classList.toggle('selected',active);
    btn.setAttribute('aria-pressed',String(active));
  });
  const hub=$('#homeYearRecapHub');
  const pageHome=$('#page-home');
  const isRecap=homeActiveTab==='recap';
  if(pageHome)pageHome.classList.toggle('is-recap-tab',isRecap);
  if(hub){
    hub.hidden=!isRecap;
    if(isRecap)renderHomeYearRecapHub();
  }
  renderHomeNewYearBanner();
}

function syncHomeRecapPillVisibility(){
  const pill=$('#homeRecapPill');
  const visible=isYearRecapPillAllowed();
  if(pill)pill.hidden=!visible;
  if(!visible&&homeActiveTab==='recap')setHomeTab('all');
  renderHomeNewYearBanner();
}
window.syncHomeRecapPillVisibility=syncHomeRecapPillVisibility;

$$('[data-home-tab]').forEach(btn=>{
  btn.onclick=()=>setHomeTab(btn.dataset.homeTab);
});
$$('[data-home-open]').forEach(btn=>{
  btn.onclick=()=>openHomeTarget(btn.dataset.homeOpen);
});
syncHomeRecapPillVisibility();
$('#createPlaylist').onclick=()=>{if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({action:'playlist'}))return;editingPlaylistId=null;createItemKind='playlist';const h=$('#playlistDialog h2');if(h)h.textContent='Создать плейлист';if($('#playlistName'))$('#playlistName').value='';$('#libraryMoreMenu').hidden=true;$('#playlistDialog').showModal();};
let createItemKind='playlist',editingPlaylistId=null;
$('#createFolderBtn')?.addEventListener('click',()=>{if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({action:'playlist'}))return;editingPlaylistId=null;createItemKind='folder';const h=$('#playlistDialog h2');if(h)h.textContent='Создать папку';if($('#playlistName'))$('#playlistName').value='';$('#libraryMoreMenu').hidden=true;$('#playlistDialog').showModal();});
$('#uploadLocalTracksBtn')?.addEventListener('click',()=>{if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({action:'playlist'}))return;$('#libraryMoreMenu').hidden=true;$('#localAudioUploadInput')?.click();});
$('#localAudioUploadInput')?.addEventListener('change',e=>{const files=e.currentTarget.files;if(files?.length)void uploadLocalAudioFiles(files);e.currentTarget.value='';});
$('#openMigrationFromLibBtn')?.addEventListener('click',()=>{$('#libraryMoreMenu').hidden=true;if(typeof window.stevsOpenSettingsSection==='function')window.stevsOpenSettingsSection('st-sec-import');else{setPage('settings');setTimeout(()=>document.getElementById('st-sec-import')?.scrollIntoView({behavior:'smooth',block:'start'}),140);}});

// Tactile Playback Speed Ruler (21ar/open-ui Spotify control)
(function initSpeedRuler(){
  const btn=$('#speedRulerBtn'),pop=$('#speedRulerPopover'),rng=$('#speedRulerRange'),val=$('#speedRulerValue'),pitchCb=$('#speedPreservePitch');
  if(!btn||!pop||!rng)return;
  const syncUi=()=>{
    const r=Number(userPlaybackSpeed.toFixed(2));
    const short=r===1?'1×':`${r}×`;
    btn.textContent=short;
    btn.classList.toggle('is-modified',Math.abs(r-1)>=0.01);
    rng.value=String(r);
    if(val)val.textContent=`${r.toFixed(2)}×`;
    if(pitchCb)pitchCb.checked=userPreservePitch;
    pop.querySelectorAll('[data-speed-preset]').forEach(p=>{
      p.classList.toggle('active',Math.abs(Number(p.dataset.speedPreset)-r)<0.02);
    });
  };
  const applySpeed=(next)=>{
    userPlaybackSpeed=Math.max(0.5,Math.min(2,Number(next)||1));
    try{localStorage.setItem('stevsmedia-playback-speed-v1',String(userPlaybackSpeed));}catch{}
    applyTrackRate(audio,activeTrackId?trackById(activeTrackId):null);
    syncUi();
  };
  btn.addEventListener('click',e=>{e.stopPropagation();const opening=pop.hidden;pop.hidden=!opening;btn.setAttribute('aria-expanded',String(opening));});
  pop.addEventListener('click',e=>e.stopPropagation());
  document.addEventListener('click',()=>{if(!pop.hidden){pop.hidden=true;btn.setAttribute('aria-expanded','false');}});
  rng.addEventListener('input',()=>applySpeed(Number(rng.value)));
  pop.querySelectorAll('[data-speed-preset]').forEach(p=>p.addEventListener('click',()=>applySpeed(Number(p.dataset.speedPreset))));
  pitchCb?.addEventListener('change',()=>{
    userPreservePitch=Boolean(pitchCb.checked);
    try{localStorage.setItem('stevsmedia-preserve-pitch-v1',userPreservePitch?'1':'0');}catch{}
    applyTrackRate(audio,activeTrackId?trackById(activeTrackId):null);
  });
  syncUi();
})();
$('#playlistDialog').addEventListener('close',()=>{if($('#playlistDialog').returnValue!=='saved')trackToAdd=null;createItemKind='playlist';editingPlaylistId=null;$('#playlistDialog').returnValue='';});
$('#savePlaylist').onclick=e=>{
  e.preventDefault();
  const name=$('#playlistName').value.trim();if(!name)return;
  if(editingPlaylistId){
    const targetPl=state.playlists.find(x=>x.id===editingPlaylistId);
    if(targetPl){
      targetPl.name=name;
      targetPl.updatedAt=Date.now();
      save();renderPlaylistNav();renderLibrary();renderQuickAccess();
      if($('#page-playlist').classList.contains('active'))renderPlaylistDetail();
      const apiUrl=getTelegramBotApiUrl();
      let linked=null;
      try{linked=JSON.parse(localStorage.getItem('stevsmedia-linked-tg-v1')||'null');}catch{}
      if(apiUrl&&linked?.id){
        fetch(`${apiUrl}/api/playlists/rename`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tgId:linked.id,playlistId:editingPlaylistId,name})}).catch(()=>{});
      }
      toast(`Переименовано: «${name}»`);
    }
    editingPlaylistId=null;
    $('#playlistDialog').returnValue='saved';$('#playlistDialog').close();$('#playlistName').value='';
    return;
  }
  const pendingTrack=trackToAdd,hasPendingTrack=Boolean(pendingTrack),isFolder=createItemKind==='folder',p={id:crypto.randomUUID(),kind:isFolder?'folder':'playlist',name,trackIds:pendingTrack?[pendingTrack]:[],trackAddedAt:pendingTrack?{[pendingTrack]:new Date().toISOString()}:{}};
  state.playlists.push(p);save();renderPlaylistNav();renderLibrary();renderQuickAccess();if($('#page-playlist').classList.contains('active'))renderPlaylistDetail();
  const apiUrl=getTelegramBotApiUrl();
  let linked=null;
  try{linked=JSON.parse(localStorage.getItem('stevsmedia-linked-tg-v1')||'null');}catch{}
  if(!isFolder&&apiUrl&&linked?.id){
    const pendingObj=pendingTrack?trackById(pendingTrack):null;
    fetch(`${apiUrl}/api/playlists`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tgId:linked.id,name,tracks:pendingObj?[pendingObj]:[]})}).catch(()=>{});
  }
  $('#playlistDialog').returnValue='saved';$('#playlistDialog').close();$('#playlistName').value='';trackToAdd=null;createItemKind='playlist';
  toast(isFolder?`Папка «${name}» создана`:hasPendingTrack?`Плейлист «${name}» создан, трек добавлен`:`Плейлист «${name}» создан`);
};$('#addTrackDialog').addEventListener('close',()=>{if(!['added','create'].includes($('#addTrackDialog').returnValue))trackToAdd=null;$('#addTrackDialog').returnValue='';});$('#addTrackDialog').querySelector('.dialog-actions .soft-button').onclick=()=>$('#addTrackDialog').close();$('#addPlaylistFromTrack').onclick=()=>{$('#addTrackDialog').returnValue='create';$('#addTrackDialog').close();$('#playlistDialog').showModal();$('#playlistName').focus();};
$('#libraryMoreButton').onclick=e=>{e.stopPropagation();const menu=$('#libraryMoreMenu');menu.hidden=!menu.hidden;$('#libraryMoreButton').setAttribute('aria-expanded',String(!menu.hidden));};document.addEventListener('click',e=>{if(!e.target.closest('#libraryMoreMenu')&&!e.target.closest('#libraryMoreButton')&&!e.target.closest('#sidebarCreatePlaylist')){$('#libraryMoreMenu').hidden=true;$('#libraryMoreButton')?.setAttribute('aria-expanded','false');}});
$$('.library-tabs-side [data-library-tab]').forEach(b=>b.onclick=()=>{libraryTab=libraryTab===b.dataset.libraryTab?'all':b.dataset.libraryTab;renderPlaylistNav();});
$('#librarySearchSide').addEventListener('input',e=>{libraryQuery=e.target.value;renderPlaylistNav();});
function positionLibrarySortMenu(){
 const menu=$('#librarySortMenu'),btn=$('#librarySortButton');
 if(!menu||!btn||menu.hidden)return;
 const rect=btn.getBoundingClientRect();
 const sidebarRect=$('.sidebar')?.getBoundingClientRect();
 const menuW=menu.offsetWidth||228;
 const menuH=menu.offsetHeight||280;
 const minLeft=sidebarRect?Math.max(12,sidebarRect.left+10):12;
 const idealLeft=rect.right-menuW;
 const left=Math.max(minLeft,Math.min(idealLeft,window.innerWidth-menuW-12));
 const top=Math.max(12,Math.min(rect.bottom+8,window.innerHeight-menuH-12));
 menu.style.left=`${Math.round(left)}px`;
 menu.style.top=`${Math.round(top)}px`;
 menu.style.right='auto';
}
function closeLibrarySortMenu(){
 const menu=$('#librarySortMenu'),btn=$('#librarySortButton');
 if(menu)menu.hidden=true;
 if(btn){btn.setAttribute('aria-expanded','false');btn.classList.remove('open');}
}
$('#librarySortButton').onclick=e=>{
 e.stopPropagation();
 const menu=$('#librarySortMenu'),btn=$('#librarySortButton');
 if(!menu)return;
 const willOpen=menu.hidden;
 if(willOpen){
  menu.hidden=false;
  btn.setAttribute('aria-expanded','true');
  btn.classList.add('open');
  positionLibrarySortMenu();
 }else{
  closeLibrarySortMenu();
 }
};
$('#librarySortMenu').querySelectorAll('[data-sort]').forEach(b=>b.onclick=()=>{librarySort=b.dataset.sort;renderPlaylistNav();closeLibrarySortMenu();});
$('#librarySortMenu').querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{libraryView=b.dataset.view;try{localStorage.setItem('stevsmedia-library-view-v1',libraryView);}catch{}renderPlaylistNav();requestAnimationFrame(positionLibrarySortMenu);});
document.addEventListener('click',e=>{if(!e.target.closest('#librarySortMenu')&&!e.target.closest('#librarySortButton'))closeLibrarySortMenu();});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeLibrarySortMenu();});
window.addEventListener('resize',positionLibrarySortMenu);

$('#welcomeCreatePlaylist').onclick=()=>$('#createPlaylist').click();
$('#playlistNav').addEventListener('click',e=>{const play=e.target.closest('.library-row-play');if(!play)return;e.preventDefault();e.stopPropagation();const row=play.closest('button');if(row?.dataset.sideRelease||row?.dataset.sideArtist)return;const isFav=row?.dataset.sideAction==='favorite',playlist=playlistById(row?.dataset.pl),ids=isFav?state.favorites:(playlist?.trackIds||[]);const tracks=ids.map(trackById).filter(t=>t&&(!playlist||!isTrackHidden(playlist.id,t.id)));if(tracks.length)toggleContextPlayback(tracks,isFav?{contextKey:'favorites',sourceLabel:'Любимые треки'}:{playlistId:playlist.id,contextKey:`playlist:${playlist.id}`,sourceLabel:playlist.name});else toast('В этом плейлисте пока нет доступных треков.');});
$('#confirmAddTrack').onclick=e=>{e.preventDefault();const p=state.playlists.find(x=>x?.id===$('#playlistSelect').value),track=trackById(trackToAdd);if(!p||!track){toast('Выбери плейлист и трек.');return;}if(!Array.isArray(p.trackIds))p.trackIds=[];if(p.trackIds.includes(trackToAdd)){toast(`«${track.title}» уже есть в «${p.name}»`);return;}p.trackIds.push(trackToAdd);p.trackAddedAt={...(p.trackAddedAt&&typeof p.trackAddedAt==='object'?p.trackAddedAt:{}),[trackToAdd]:new Date().toISOString()};if(Array.isArray(p.tracks))p.tracks.push(track);save();try{const apiUrl=getTelegramBotApiUrl();const linked=JSON.parse(localStorage.getItem('stevsmedia-linked-tg-v1')||'null');if(apiUrl&&linked?.id){fetch(`${apiUrl}/api/playlists/add`,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({tgId:linked.id,playlistId:p.id,track})}).catch(()=>{});}}catch{}$('#addTrackDialog').returnValue='added';$('#addTrackDialog').close();trackToAdd=null;renderLibrary();renderPlaylistNav();renderQuickAccess();renderHomeRails();if($('#page-playlist').classList.contains('active'))renderPlaylistDetail();if($('#page-artist').classList.contains('active'))renderArtistPage();toast(`«${track.title}» добавлен в «${p.name}»`);};
$('#playerFavorite').onclick=()=>{if(!activeTrackId){toast('Сначала выбери трек из своей медиатеки.');return;}toggleFavoriteTrack(activeTrackId);syncPlayerFavoriteBtn(state.favorites.includes(activeTrackId));renderNowPlaying();syncFavoritesButton();};
$('#playFavorites').onclick=()=>{const tracks=getVisibleFavoriteTracks();if(!tracks.length){toast('В этой подборке пока нет сохранённых треков.');return;}toggleContextPlayback(tracks,{contextKey:'favorites',sourceLabel:'Любимые треки'});};$('#shuffleFavorites').onclick=()=>{const tracks=getVisibleFavoriteTracks();if(!tracks.length){toast('В этой подборке пока нет сохранённых треков.');return;}toggleShuffleFor(tracks);};$('#downloadFavorites').onclick=()=>toggleCollectionOffline(getVisibleFavoriteTracks(),$('#downloadFavorites'),$('#offlineProgressLabel'));
syncMainPlayBtn(false);
$('#playBtn').onclick=()=>{if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({track:activeTrackId?trackById(activeTrackId):allTracks()[0],action:'play'}))return;if(window.playbackSyncService?.isRemoteControlling?.()){window.playbackSyncService.sendRemoteCommand('toggle');return;}if(!audio.src){const selected=activeTrackId?trackById(activeTrackId):allTracks()[0];if(selected)playTrack(selected.id,queue.length?queue.map(trackById).filter(Boolean):allTracks());return;}if(audio.paused){const curTrack=activeTrackId?trackById(activeTrackId):null;if(!isAppOnline()&&curTrack&&!isTrackAvailableOffline(curTrack)){toast(`Нет интернета. Скачай «${curTrack.title}» заранее для офлайн-прослушивания.`);return;}window.playbackSyncService?.claimLocalPlayback?.();audio.play().catch(()=>{});}else audio.pause();};audio.onplay=()=>{if(typeof window.isStevsAuthenticated==='function'&&!window.isStevsAuthenticated()){audio.pause();window.openAuthGate?.({track:activeTrackId?trackById(activeTrackId):null,action:'play'});return;}const curTrack=activeTrackId?trackById(activeTrackId):null;if(!isAppOnline()&&curTrack&&!isTrackAvailableOffline(curTrack)){audio.pause();syncMainPlayBtn(false);toast(`Нет интернета. Скачай «${curTrack.title}» заранее для офлайн-прослушивания.`);return;}window.playbackSyncService?.broadcastExclusiveClaim?.({trackId:curTrack?.id||'',title:curTrack?.title||'',artist:curTrack?.artist||''});window.stevsmediaDesktop?.setPlaybackState?.(true);enableAudioVisualizer();syncMainPlayBtn(true);$$('.track-row').forEach(row=>row.classList.toggle('is-audio-playing',row.querySelector('[data-play-track]')?.dataset.playTrack===activeTrackId));$$('.row-play-icon').forEach(x=>{const live=x.closest('[data-play-track]')?.dataset.playTrack===activeTrackId;x.textContent=live?'Ⅱ':'▶';});syncFavoritesButton();window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));window.syncPlaybackState?.(true);if(snippetSession)syncSnippetPlayIcon();};audio.onpause=()=>{window.stevsmediaDesktop?.setPlaybackState?.(false);syncMainPlayBtn(false);$$('.track-row').forEach(row=>row.classList.remove('is-audio-playing'));$$('.row-play-icon').forEach(x=>x.textContent='▶');syncFavoritesButton();window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));window.syncPlaybackState?.(true);if(snippetSession)syncSnippetPlayIcon();};audio.onerror=()=>{const code=audio.error?.code;if(!code||code===1)return;const active=activeTrackId?trackById(activeTrackId):null;if(code===2&&!audio.paused)return;if(active){const tok=playbackToken;void tryRecoverAudioPlayback(active,audio,tok,`onerror_${code}`).then(recovered=>{if(recovered||tok!==playbackToken)return;console.warn('Audio source warning:',audio.currentSrc,code);toast(!isAppOnline()?'Нет интернета. Скачай трек заранее для прослушивания офлайн.':'Не удалось открыть аудиопоток «'+active.title+'». Проверь интернет.');});return;}console.warn('Audio source warning:',audio.currentSrc,code);toast(!isAppOnline()?'Нет интернета. Скачай трек заранее для прослушивания офлайн.':'Не удалось прочитать аудиофайл.');};function bindTouchFriendlySeek(seekEl,{getDuration,onPreview,onCommit,setSeekingFlag}){if(!seekEl)return;let holdTimer=0;const pctFromClientX=clientX=>{const rect=seekEl.getBoundingClientRect();if(!rect||rect.width<=0)return Number(seekEl.value)||0;return Math.max(0,Math.min(100,((clientX-rect.left)/rect.width)*100));};const paintPct=pct=>{const dur=getDuration();if(!Number.isFinite(dur)||dur<=0)return;const cPct=Math.max(0,Math.min(100,pct));seekEl.value=String(cPct);seekEl.style.setProperty('--seek-progress',`${cPct}%`);onPreview?.(cPct,dur);};const finish=()=>{const dur=getDuration();if(Number.isFinite(dur)&&dur>0){onCommit?.(Math.max(0,Math.min(100,Number(seekEl.value))),dur);}clearTimeout(holdTimer);holdTimer=setTimeout(()=>setSeekingFlag?.(false),200);};seekEl.addEventListener('pointerdown',e=>{clearTimeout(holdTimer);setSeekingFlag?.(true);if(Number.isFinite(e.clientX))paintPct(pctFromClientX(e.clientX));});seekEl.addEventListener('pointermove',e=>{if(!e.buttons)return;if(Number.isFinite(e.clientX))paintPct(pctFromClientX(e.clientX));});seekEl.addEventListener('touchstart',e=>{clearTimeout(holdTimer);setSeekingFlag?.(true);const t=e.touches?.[0];if(t)paintPct(pctFromClientX(t.clientX));},{passive:true});seekEl.addEventListener('touchmove',e=>{const t=e.touches?.[0];if(t){e.preventDefault();paintPct(pctFromClientX(t.clientX));}},{passive:false});seekEl.addEventListener('input',()=>{const dur=getDuration();if(!Number.isFinite(dur)||dur<=0)return;const pct=Math.max(0,Math.min(100,Number(seekEl.value)));paintPct(pct);onPreview?.(pct,dur,true);});seekEl.addEventListener('change',finish);seekEl.addEventListener('pointerup',finish);seekEl.addEventListener('pointercancel',finish);seekEl.addEventListener('touchend',finish,{passive:true});seekEl.addEventListener('touchcancel',finish,{passive:true});}window.stevsBindRangeSeek=bindTouchFriendlySeek;let isSeeking=false;const seekBar=$('#seekBar');const getMainSeekDur=()=>window.playbackSyncService?.isRemoteControlling?.()?(window.playbackSyncService?.getRemoteDuration?.()||0):effectiveDuration(audio);audio.onloadedmetadata=()=>{delete audio.dataset.triedLocalFallback;delete audio.dataset.streamRetryStage;const dur=effectiveDuration(audio);$('#duration').textContent=formatTime(dur);seekBar.disabled=!(Number.isFinite(dur)&&dur>0);const active=activeTrackId?trackById(activeTrackId):null;if(active&&active.style==='Telegram Downloads'&&Number.isFinite(dur)&&dur>0&&!active.duration){try{const list=getTelegramDownloads().map(x=>(x.id===active.id||x.catalogId===active.id)?{...x,duration:Math.round(dur)}:x);localStorage.setItem(telegramDownloadsKey,JSON.stringify(list));document.querySelectorAll(`[data-row-track-id="${CSS.escape(active.id)}"] .row-time`).forEach(el=>{el.textContent=formatTime(dur);});}catch{}}window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));};bindTouchFriendlySeek(seekBar,{getDuration:getMainSeekDur,setSeekingFlag:v=>{isSeeking=v;},onPreview:(pct,dur,fromInput)=>{const target=Math.min(dur-0.06,dur*(pct/100));$('#currentTime').textContent=formatTime(Math.max(0,target));if(fromInput&&!window.playbackSyncService?.isRemoteControlling?.()){const rate=Number(audio.playbackRate)||1;try{audio.currentTime=Math.max(0,target*rate);}catch{}}},onCommit:(pct,dur)=>{const targetSec=Math.max(0,dur*(pct/100));const remote=window.playbackSyncService?.isRemoteControlling?.();if(remote){window.playbackSyncService.sendRemoteCommand('seek',{position_sec:targetSec});}else{const rate=Number(audio.playbackRate)||1;if(pct>=99.4){try{audio.currentTime=Math.max(0,(audio.duration||dur*rate)-0.04);}catch{}}else{try{audio.currentTime=Math.max(0,targetSec*rate);}catch{}}$('#currentTime').textContent=formatTime(effectiveCurrentTime(audio));window.syncPlaybackState?.(true);}}});audio.ontimeupdate=()=>{if(window.playbackSyncService?.isRemoteControlling?.())return;const dur=effectiveDuration(audio),cur=effectiveCurrentTime(audio);if(Number.isFinite(dur)&&dur>0){if(!isSeeking){seekBar.value=Math.min(100,cur/dur*100);seekBar.style.setProperty('--seek-progress',`${seekBar.value}%`);$('#currentTime').textContent=formatTime(cur);}$('#duration').textContent=formatTime(dur);window.dispatchEvent(new CustomEvent('stevsmedia:timeupdate',{detail:{cur,dur}}));}};$('#volumeBar').oninput=()=>{const v=Number($('#volumeBar').value);audio.volume=v;$('#snippetVolume').value=$('#volumeBar').value;if(snippetSession)snippetSession.volume=audio.volume;if(window.playbackSyncService?.isRemoteControlling?.()){window.playbackSyncService.sendRemoteCommand('volume',{volume:v});}};audio.volume=.8;$('#snippetVolume').value='0.8';
function pickSmartTasteTracks(excludeIds=new Set(),anchorTrack=null,limit=16){
  const catalog=allTracks().filter(t=>t&&(isAppOnline()||isTrackAvailableOffline(t)));
  if(!catalog.length)return[];
  const favSet=new Set(state.favorites||[]);
  const followSet=followedArtists();
  const favArtists=new Set();
  const favStyles=new Set();
  (state.favorites||[]).forEach(fid=>{
    const ft=trackById(fid);
    if(!ft)return;
    if(ft.style)favStyles.add(ft.style);
    String(ft.artist||'').split(/,\s*/).forEach(n=>{const c=n.trim().toLowerCase();if(c)favArtists.add(c);});
  });
  followSet.forEach(n=>{const c=String(n||'').trim().toLowerCase();if(c)favArtists.add(c);});
  const anchorArtists=new Set(String(anchorTrack?.artist||'').split(/,\s*/).map(s=>s.trim().toLowerCase()).filter(Boolean));
  const anchorStyle=anchorTrack?.style||'';
  let pool=catalog.filter(t=>!excludeIds.has(t.id)&&t.id!==activeTrackId);
  if(!pool.length)pool=catalog.filter(t=>t.id!==activeTrackId);
  if(!pool.length)return[];
  const scored=pool.map(t=>{
    let score=Math.random()*2.6;
    const creators=String(t.artist||'').split(/,\s*/).map(s=>s.trim().toLowerCase()).filter(Boolean);
    if(favSet.has(t.id))score+=2.4;
    if(creators.some(c=>favArtists.has(c)))score+=2.0;
    if(anchorStyle&&t.style===anchorStyle)score+=1.5;
    if(creators.some(c=>anchorArtists.has(c)))score+=1.1;
    if(t.style&&favStyles.has(t.style))score+=1.2;
    return {id:t.id,score};
  });
  scored.sort((a,b)=>b.score-a.score);
  const topSlice=scored.slice(0,Math.max(limit*2,24));
  for(let i=topSlice.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [topSlice[i],topSlice[j]]=[topSlice[j],topSlice[i]];
  }
  return topSlice.slice(0,limit).map(x=>x.id);
}
function extendSmartShuffleQueue(limit=12){
  if(shuffleMode!==2)return false;
  const recentExclude=new Set(queue.slice(-Math.min(queue.length,45)));
  const anchor=activeTrackId?trackById(activeTrackId):null;
  const fresh=pickSmartTasteTracks(recentExclude,anchor,limit);
  if(!fresh.length)return false;
  queue.push(...fresh);
  window.drawQueueDrawer?.();
  return true;
}
window.extendSmartShuffleQueue=extendSmartShuffleQueue;
function skip(direction){
  if(queuePlaylistId&&shuffleMode!==2)queue=queue.filter(id=>!isTrackHidden(queuePlaylistId,id));
  if(!queue.length){audio.pause();return;}
  let currentPosition=queue.indexOf(activeTrackId);
  if(currentPosition<0)currentPosition=Math.max(-1,Math.min(queueIndex-1,queue.length-1));
  const step=direction<0?-1:1;
  const maxChecks=queue.length+12;
  let candidate=currentPosition;
  for(let tried=0;tried<maxChecks;tried++){
    candidate+=step;
    if(candidate<0){
      if(repeatMode===2)candidate=queue.length-1;
      else{try{audio.currentTime=0;}catch{}return;}
    }
    if(candidate>=queue.length){
      if(shuffleMode===2){
        if(!extendSmartShuffleQueue(12)){
          if(repeatMode===2)candidate=0;
          else{audio.pause();return;}
        }
      }else if(repeatMode===2){
        candidate=0;
      }else{
        audio.pause();return;
      }
    }
    const candTrack=trackById(queue[candidate]);
    if(candTrack&&(isAppOnline()||isTrackAvailableOffline(candTrack))){
      queueIndex=candidate;
      playTrack(queue[queueIndex],queue.map(trackById).filter(Boolean),true);
      return;
    }
  }
  audio.pause();
  syncMainPlayBtn(false);
  toast('Нет интернета — в очереди нет скачанных треков для офлайн-режима.');
}$('#prevBtn').onclick=()=>{if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({action:'play'}))return;if(window.playbackSyncService?.isRemoteControlling?.()){window.playbackSyncService.sendRemoteCommand('prev');return;}if(audio.currentTime>3)audio.currentTime=0;else skip(-1);};$('#nextBtn').onclick=()=>{if(typeof window.requireStevsAuth==='function'&&!window.requireStevsAuth({action:'play'}))return;if(window.playbackSyncService?.isRemoteControlling?.()){window.playbackSyncService.sendRemoteCommand('next');return;}skip(1);};audio.onended=()=>{if(snippetSession){moveSnippet(1);return;}if(repeatMode===1){audio.currentTime=0;audio.play().catch(()=>{});}else skip(1);};
function syncShuffleButton(){
  const labels=['Перемешивание выключено','Обычное перемешивание','Умное перемешивание (по твоему вкусу)'];
  ['#shuffleBtn','#fsShuffle','#shuffleFavorites','#detailShuffle','#albumShuffle','#artistShuffle'].forEach(selector=>{
    const button=$(selector);
    if(!button)return;
    button.classList.toggle('selected',shuffleMode>0);
    button.classList.toggle('smart-shuffle',shuffleMode===2);
    button.setAttribute('aria-pressed',String(shuffleMode>0));
    button.dataset.mode=String(shuffleMode);
    button.innerHTML=shuffleIconSvg(shuffleMode===2);
    button.setAttribute('aria-label',labels[shuffleMode]);
    button.title=`${labels[shuffleMode]} · нажми, чтобы изменить`;
  });
}
function syncRepeatButton(){
  const labels=[
    'Повтор выключен',
    'Повтор трека',
    shuffleMode===2?'Повтор по твоему вкусу (Умное перемешивание)':'Повтор плейлиста'
  ];
  ['#repeatBtn','#fsRepeat'].forEach(selector=>{
    const button=$(selector);
    if(!button)return;
    button.classList.toggle('selected',repeatMode>0);
    button.classList.toggle('repeat-one-active',repeatMode===1);
    button.classList.toggle('repeat-all-active',repeatMode===2);
    button.setAttribute('aria-pressed',String(repeatMode>0));
    button.dataset.mode=String(repeatMode);
    button.innerHTML=repeatIconSvg(repeatMode);
    button.setAttribute('aria-label',labels[repeatMode]);
    button.title=`${labels[repeatMode]} · нажми, чтобы изменить`;
  });
}
window.syncShuffleButton=syncShuffleButton;
window.syncRepeatButton=syncRepeatButton;
function applyShuffleToQueue(tracks){
  if(!tracks.length)return;
  const ids=tracks.map(t=>t.id),queued=queue[queueIndex],current=ids.includes(queued)?queued:ids.includes(activeTrackId)?activeTrackId:ids[0];
  if(!queueBase.length||!ids.every(id=>queueBase.includes(id)))queueBase=[...ids];
  if(shuffleMode===0){
    const restored=queueBase.filter(id=>Boolean(trackById(id)));
    queue=restored.length?restored:[...ids];
    const idx=queue.indexOf(current);
    queueIndex=idx>=0?idx:0;
    return;
  }
  const baseSource=queueBase.length?queueBase:ids;
  let candidates=baseSource.filter(id=>id!==current);
  if(shuffleMode===2){
    const currentTrack=trackById(current);
    const recCount=Math.max(8,Math.min(18,Math.ceil(baseSource.length*0.6)));
    const similar=pickSmartTasteTracks(new Set([current,...candidates]),currentTrack,recCount);
    candidates=[...candidates,...similar];
  }
  candidates.sort(()=>Math.random()-.5);
  queue=[current,...candidates];
  queueIndex=0;
}
function toggleShuffleFor(tracks=queue.map(trackById).filter(Boolean),playlistId=null){
  const list=tracks.length?tracks:allTracks();
  if(!list.length)return;
  shuffleMode=(shuffleMode+1)%3;
  shuffled=shuffleMode>0;
  if(playlistId!==null)queuePlaylistId=playlistId;
  localStorage.setItem('stevsmedia-shuffle-mode-v1',String(shuffleMode));
  localStorage.setItem('stevsmedia-shuffle-v1',String(shuffled));
  applyShuffleToQueue(list);
  syncShuffleButton();
  syncRepeatButton();
  renderNowPlaying();
  window.drawQueueDrawer?.();
  window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));
  window.syncPlaybackState?.(true);
  toast(['Перемешивание выключено','Обычное перемешивание включено','Умное перемешивание: играет по твоему вкусу из всего каталога'][shuffleMode]);
}
function cycleRepeatMode(){
  repeatMode=(repeatMode+1)%3;
  localStorage.setItem('stevsmedia-repeat-mode-v1',String(repeatMode));
  syncRepeatButton();
  window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));
  window.syncPlaybackState?.(true);
  const toastLabels=[
    'Повтор выключен',
    'Повтор трека — композиция играет бесконечно',
    shuffleMode===2?'Повтор включён — при умном перемешивании играет по твоему вкусу':'Повтор плейлиста включён'
  ];
  toast(toastLabels[repeatMode]);
}
syncShuffleButton();
syncRepeatButton();
$('#shuffleBtn').onclick=()=>toggleShuffleFor(queueBase.length?queueBase.map(trackById).filter(Boolean):(queue.length?queue.map(trackById).filter(Boolean):allTracks()));
$('#shuffleFavorites').onclick=()=>{const tracks=getVisibleFavoriteTracks();if(!tracks.length){toast('В этой подборке пока нет сохранённых треков.');return;}toggleShuffleFor(tracks);};
$('#repeatBtn').onclick=()=>cycleRepeatMode();
$('#sidebarCollapse').onclick=()=>setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed'));
$('#sidebarCreatePlaylist').onclick=e=>{e.stopPropagation();const menu=$('#libraryMoreMenu');if(!menu){$('#playlistDialog').showModal();return;}menu.hidden=!menu.hidden;$('#sidebarCreatePlaylist').setAttribute('aria-expanded',String(!menu.hidden));};
document.addEventListener('click',e=>{if(!e.target.closest('#libraryMoreMenu')&&!e.target.closest('#sidebarCreatePlaylist')&&!e.target.closest('#libraryMoreButton')){$('#sidebarCreatePlaylist')?.setAttribute('aria-expanded','false');}});
const searchHistoryKey='stevsmedia-search-history-v1';
function getSearchHistory(){
  try{const arr=JSON.parse(localStorage.getItem(searchHistoryKey)||'[]');return Array.isArray(arr)?arr:[];}catch{return[];}
}
function saveSearchHistory(list){
  try{localStorage.setItem(searchHistoryKey,JSON.stringify(list.slice(0,12)));}catch{}
}
function recordSearchHistoryItem(item){
  if(!item||!item.key)return;
  const list=getSearchHistory().filter(x=>x.key!==item.key);
  list.unshift({...item,savedAt:Date.now()});
  saveSearchHistory(list);
  if(item.type==='artist'||item.type==='global-artist'){
    recordTasteSignal({artist:item.title,weight:5.0});
  }else if(item.type==='track'){
    const subArtist=String(item.subtitle||'').replace(/^Трек\s*·\s*/i,'').split('·')[0].trim();
    if(subArtist)recordTasteSignal({artist:subArtist,weight:3.2});
  }else if(item.title){
    recordTasteSignal({query:item.title,weight:2.5});
  }
}
function removeSearchHistoryItem(key){
  saveSearchHistory(getSearchHistory().filter(x=>x.key!==key));
  renderSearchPopover($('#globalSearch')?.value||'');
}
function clearSearchHistory(){
  saveSearchHistory([]);
  renderSearchPopover($('#globalSearch')?.value||'');
  toast('История поиска очищена');
}
function positionSearchPopover(){
  const pop=$('#searchPopover'),wrap=$('#globalSearchWrap')||$('.global-search');
  if(!pop||!wrap||pop.hidden)return;
  const rect=wrap.getBoundingClientRect();
  const width=Math.min(Math.max(rect.width,440),window.innerWidth-24);
  const left=Math.max(12,Math.min(rect.left,window.innerWidth-width-12));
  pop.style.left=`${Math.round(left)}px`;
  pop.style.top=`${Math.round(rect.bottom+8)}px`;
  pop.style.width=`${Math.round(width)}px`;
}
function closeSearchPopover({blurInput=false}={}){
  const pop=$('#searchPopover'),wrap=$('#globalSearchWrap')||$('.global-search');
  if(pop)pop.hidden=true;
  if(wrap)wrap.classList.remove('search-open');
  document.body.classList.remove('search-popover-open');
  if(blurInput&&document.activeElement===$('#globalSearch'))$('#globalSearch')?.blur();
}
function openSearchPopover(){
  const pop=$('#searchPopover'),wrap=$('#globalSearchWrap')||$('.global-search');
  if(!pop)return;
  const currentQ=$('#globalSearch')?.value||'';
  const hasContent=Boolean(String(currentQ).trim())||getSearchHistory().length>0;
  if(wrap)wrap.classList.add('search-open');
  document.body.classList.add('search-popover-open');
  if(!hasContent){
    pop.hidden=true;
    pop.innerHTML='';
    const clearBtn=$('#globalSearchClear');
    if(clearBtn)clearBtn.hidden=!String(currentQ).length;
    return;
  }
  pop.hidden=false;
  renderSearchPopover(currentQ);
  positionSearchPopover();
}
function resolveArtistSearchCover(name){
  const prof=findArtistProfile(name);
  if(prof?.avatar)return prof.avatar;
  const sample=allTracks().find(t=>String(t.artist||'').split(/,\s*/).includes(name)&&t.cover);
  return sample?.cover||'';
}
function buildSearchRowHtml(item,{removable=false}={}){
  const isArtist=item.type==='artist'||item.type==='global-artist';
  const coverUrl=item.cover||(isArtist?resolveArtistSearchCover(item.title):'');
  const artHtml=coverUrl
    ? `<span class="search-pop-art ${isArtist?'is-circle':''}" style="background-image:url('${esc(coverUrl)}')"></span>`
    : `<span class="search-pop-art ${isArtist?'is-circle':''} is-fallback">${esc((item.title||'♫').slice(0,1).toUpperCase())}</span>`;
  const verifiedBadge=isArtist&&(item.type==='global-artist'||findArtistProfile(item.title)?.verified)?verifiedSealSvg:'';
  const expBadge=item.explicit?'<span class="explicit-pill">E</span>':'';
  const licBadge=item.type==='track'&&item.rightsTier==='cc'
    ? '<span class="license-pill is-cc">Без АП</span>'
    : '';
  const durHtml=item.duration?`<span class="search-pop-dur">${formatTime(item.duration)}</span>`:'';
  const remBtn=removable?`<button type="button" class="search-pop-remove" data-sp-remove="${esc(item.key)}" title="Удалить из истории" aria-label="Удалить из истории">×</button>`:'';
  let trackQuickActions='';
  if(item.type==='track'&&!removable){
    const isSaved=state.favorites.includes(item.id);
    const favSvg=isSaved
      ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5 10 17l8.5-9.5"></path></svg>'
      : '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M12 6v12M6 12h12"></path></svg>';
    const plSvg='<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h12M4 12h9M4 18h7M18 11v8M14 15h8"></path></svg>';
    trackQuickActions=`<span class="search-pop-actions">
      <button type="button" class="search-pop-act-btn ${isSaved?'is-saved':''}" data-sp-fav="${esc(item.id)}" title="${isSaved?'Убрать из любимых':'Добавить в любимые'}" aria-label="${isSaved?'Убрать из любимых':'Добавить в любимые'}">${favSvg}</button>
      <button type="button" class="search-pop-act-btn" data-sp-playlist="${esc(item.id)}" title="Добавить в плейлист" aria-label="Добавить в плейлист">${plSvg}</button>
    </span>`;
  }
  return `<div class="search-pop-row" role="option" data-sp-type="${esc(item.type)}" data-sp-id="${esc(item.id)}" data-sp-key="${esc(item.key)}">
    <button type="button" class="search-pop-main">
      ${artHtml}
      <span class="search-pop-meta">
        <b class="search-pop-title"><span>${esc(item.title)}</span>${verifiedBadge}${licBadge}</b>
        <small class="search-pop-sub">${expBadge}<span>${esc(item.subtitle||'')}</span></small>
      </span>
      ${durHtml}
    </button>
    ${trackQuickActions}
    ${remBtn}
  </div>`;
}
function renderSearchPopover(q='',globalData=null,globalLoading=false){
  const pop=$('#searchPopover');if(!pop)return;
  const clearBtn=$('#globalSearchClear');
  if(clearBtn)clearBtn.hidden=!String(q||'').length;
  const rawQ=String(q||'').trim();
  const term=rawQ.toLocaleLowerCase('ru');
  const aliases={'бразильский фонк':'brazilian phonk','бразильский фанк':'brazilian funk','монтежем':'montagem','замедленный':'slowed','ускоренный':'sped up','бонес':'bones','боунс':'bones'};
  const needle=aliases[term]||term;

  if(!needle){
    clearTimeout(_globalSearchDebounce);
    _globalSearchSeq++;
    _globalSearchLastResult=null;
    const hist=getSearchHistory();
    if(hist.length){
      pop.hidden=false;
      pop.innerHTML=`<div class="search-pop-head"><span>История поиска</span><button type="button" class="search-pop-clear-all" id="spClearAllBtn">Очистить историю</button></div><div class="search-pop-list">${hist.map(item=>buildSearchRowHtml(item,{removable:true})).join('')}</div>`;
      positionSearchPopover();
      wireSearchPopoverEvents(pop);
    }else{
      pop.hidden=true;
      pop.innerHTML='';
    }
    return;
  }
  pop.hidden=false;
  positionSearchPopover();

  const tier=_globalSearchTier||'all';
  const filterBarHtml=`<div class="search-pop-filters" role="tablist" aria-label="Фильтр лицензии">
    <button type="button" class="search-pop-filter-btn ${tier==='all'?'selected':''}" data-sp-tier="all">Все</button>
    <button type="button" class="search-pop-filter-btn ${tier==='licensed'?'selected':''}" data-sp-tier="licensed">С АП · 100M+</button>
    <button type="button" class="search-pop-filter-btn ${tier==='cc'?'selected':''}" data-sp-tier="cc">Без АП · CC</button>
  </div>`;

  const catalog=allTracks();
  const trackMatches=tier==='cc'?[]:catalog.filter(t=>`${t.title} ${t.artist} ${t.album||''} ${t.style||''}`.toLocaleLowerCase('ru').includes(needle));
  const allArtistNames=[...new Set(catalog.flatMap(t=>String(t.artist||'').split(/,\s*/)).map(s=>s.trim()).filter(Boolean))];
  const matchedArtists=tier==='cc'?[]:allArtistNames
    .filter(n=>n.toLocaleLowerCase('ru').includes(needle))
    .sort((a,b)=>{
      const al=a.toLocaleLowerCase('ru'),bl=b.toLocaleLowerCase('ru');
      const ae=al===needle?2:al.startsWith(needle)?1:0;
      const be=bl===needle?2:bl.startsWith(needle)?1:0;
      return be-ae||getLiveArtistListeners(b)-getLiveArtistListeners(a);
    })
    .slice(0,4)
    .map(name=>({key:`artist:${name}`,type:'artist',id:name,title:name,subtitle:'Исполнитель',cover:resolveArtistSearchCover(name)}));

  const seenAlbums=new Set();
  const matchedAlbums=[];
  if(tier!=='cc'){
    for(const t of catalog){
      const albTitle=String(t.releaseTitle||t.album||'').trim();
      if(!albTitle)continue;
      const ak=albTitle.toLowerCase();
      if(seenAlbums.has(ak))continue;
      if(ak.includes(needle)||String(t.artist||'').toLocaleLowerCase('ru').includes(needle)){
        seenAlbums.add(ak);
        matchedAlbums.push({key:`album:${t.id}`,type:'album',id:t.id,title:albTitle,subtitle:`${t.year?`${t.year} · `:''}Альбом · ${t.artist}`,cover:t.cover||''});
      }
      if(matchedAlbums.length>=4)break;
    }
  }

  const allPlaylists=[buildWeeklyDiscoveriesPlaylist(),...state.playlists];
  const matchedPlaylists=tier==='cc'?[]:allPlaylists
    .filter(p=>String(p.name||'').toLocaleLowerCase('ru').includes(needle))
    .slice(0,3)
    .map(p=>{
      const firstCover=p.cover||(p.trackIds||[]).map(trackById).find(x=>x?.cover)?.cover||'';
      return {key:`playlist:${p.id}`,type:'playlist',id:p.id,title:p.name,subtitle:`Плейлист · ${trackCountLabel((p.trackIds||[]).length)}`,cover:firstCover};
    });

  const topTracks=trackMatches.slice(0,5).map(t=>({
    key:`track:${t.id}`,
    type:'track',
    id:t.id,
    title:t.title,
    subtitle:`Трек · ${t.artist||'StevsMedia'}`,
    cover:t.cover||'',
    explicit:Boolean(t.explicit),
    rightsTier:t.rightsTier||'licensed',
    duration:t.duration
  }));

  // Trigger debounced Global Aggregator search (100M+ copyrighted + Royalty-Free CC Audius)
  const cacheHit=_globalSearchLastResult&&_globalSearchLastResult.query?.toLowerCase()===rawQ.toLowerCase()&&_globalSearchLastResult.tier===tier?_globalSearchLastResult:null;
  const activeGlobal=globalData||cacheHit;
  let showLoading=globalLoading;
  if(!globalData&&!activeGlobal&&rawQ.length>=2&&isAppOnline()){
    showLoading=true;
    clearTimeout(_globalSearchDebounce);
    const seq=++_globalSearchSeq;
    _globalSearchDebounce=setTimeout(async()=>{
      const res=await fetchGlobalSearch(rawQ,10,tier);
      if(seq!==_globalSearchSeq)return;
      if(String($('#globalSearch')?.value||'').trim().toLowerCase()!==rawQ.toLowerCase())return;
      _globalSearchLastResult=res||{query:rawQ,tier,artists:[],tracks:[],albums:[],ccTracks:[]};
      if(rawQ.length>=3&&res?.artists?.[0]?.name){
        recordTasteSignal({artist:res.artists[0].name,query:rawQ,weight:1.8});
      }
      renderSearchPopover(rawQ,_globalSearchLastResult,false);
    },260);
  }

  // Merge deduplicated Global Artists, Tracks & Albums
  const localArtistSet=new Set(matchedArtists.map(a=>a.title.toLowerCase()));
  const globalArtists=(activeGlobal?.artists||[])
    .filter(a=>a?.name&&!localArtistSet.has(a.name.toLowerCase()))
    .slice(0,4)
    .map(a=>({
      key:`gartist:${a.id}`,
      type:'global-artist',
      id:`${a.id}::${a.name}`,
      title:a.name,
      subtitle:a.fans?`Исполнитель · ${formattedMetric(a.fans)} фанатов`:'Исполнитель · Мировой каталог',
      cover:a.avatar||''
    }));

  const localTrackSig=new Set(topTracks.map(t=>`${t.title.toLowerCase()}::${t.subtitle.toLowerCase()}`));
  const globalTrackObjs=(activeGlobal?.tracks||[])
    .filter(t=>t&&t.id&&!localTrackSig.has(`${t.title.toLowerCase()}::трек · ${(t.artist||'').toLowerCase()}`))
    .slice(0,8);
  const globalTracks=globalTrackObjs.map(t=>({
    key:`track:${t.id}`,
    type:'track',
    id:t.id,
    title:t.title,
    subtitle:`Трек · ${t.artist}`,
    cover:t.cover||'',
    explicit:Boolean(t.explicit),
    rightsTier:t.rightsTier||'licensed',
    duration:t.duration
  }));

  const ccTrackObjs=tier==='licensed'?[]:(activeGlobal?.ccTracks||[])
    .filter(t=>t&&t.id&&!globalTrackObjs.some(g=>g.id===t.id))
    .slice(0,tier==='cc'?10:4);
  const ccRows=ccTrackObjs.map(t=>({
    key:`track:${t.id}`,
    type:'track',
    id:t.id,
    title:t.title,
    subtitle:`${t.artist} · ${t.licenseLabel||'Свободный каталог'}`,
    cover:t.cover||'',
    explicit:false,
    rightsTier:'cc',
    duration:t.duration
  }));

  const globalAlbums=(activeGlobal?.albums||[])
    .slice(0,4)
    .map(al=>({
      key:`galbum:${al.id}`,
      type:al.isItunesOnly?'track':'global-album',
      id:al.isItunesOnly?(al.seedTrackId||''):al.id,
      title:al.title,
      subtitle:`${al.year?`${al.year} · `:''}${al.recordType==='single'?'Сингл':al.recordType==='ep'?'EP':'Альбом'} · ${al.artist}`,
      cover:al.cover||''
    }))
    .filter(x=>x.id);

  const combinedArtists=[...matchedArtists,...globalArtists];
  const combinedTracks=[...topTracks,...globalTracks];
  const combinedAlbums=[...matchedPlaylists,...matchedAlbums,...globalAlbums];
  const combinedTrackPool=[...trackMatches,...globalTrackObjs,...ccTrackObjs];

  if(!combinedArtists.length&&!combinedTracks.length&&!combinedAlbums.length&&!ccRows.length){
    if(showLoading){
      pop.innerHTML=`${filterBarHtml}<div class="search-pop-loading"><span class="search-pop-spinner"></span><span>Ищем «<b>${esc(rawQ)}</b>» в каталоге…</span></div>`;
    }else{
      pop.innerHTML=`${filterBarHtml}<div class="search-pop-empty">По запросу «<b>${esc(rawQ)}</b>» ничего не найдено</div>`;
    }
    wireSearchPopoverEvents(pop,combinedTrackPool);
    return;
  }

  const sections=[filterBarHtml];
  if(combinedArtists.length){
    sections.push(`<div class="search-pop-section"><div class="search-pop-head"><span>Исполнители</span>${globalArtists.length?'<span class="search-pop-global-pill">100M+ каталог</span>':''}</div><div class="search-pop-list">${combinedArtists.map(x=>buildSearchRowHtml(x)).join('')}</div></div>`);
  }
  if(combinedTracks.length){
    sections.push(`<div class="search-pop-section"><div class="search-pop-head"><span>Треки</span>${globalTracks.length?`<span class="search-pop-global-pill">${tier==='cc'?'Без АП · CC':'Полные треки'}</span>`:''}</div><div class="search-pop-list">${combinedTracks.map(x=>buildSearchRowHtml(x)).join('')}</div></div>`);
  }
  if(ccRows.length&&tier!=='cc'){
    sections.push(`<div class="search-pop-section"><div class="search-pop-head"><span>Свободная музыка · Без АП</span><span class="search-pop-global-pill">CC / Audius</span></div><div class="search-pop-list">${ccRows.map(x=>buildSearchRowHtml(x)).join('')}</div></div>`);
  }
  if(combinedAlbums.length){
    sections.push(`<div class="search-pop-section"><div class="search-pop-head"><span>Альбомы и плейлисты</span></div><div class="search-pop-list">${combinedAlbums.map(x=>buildSearchRowHtml(x)).join('')}</div></div>`);
  }
  if(showLoading){
    sections.push(`<div class="search-pop-loading"><span class="search-pop-spinner"></span><span>Ищем ещё в мировом каталоге…</span></div>`);
  }
  pop.innerHTML=sections.join('');
  wireSearchPopoverEvents(pop,combinedTrackPool);
}
function activateSearchResult(type,id,trackMatches=[]){
  if(type==='artist'){
    recordSearchHistoryItem({key:`artist:${id}`,type:'artist',id,title:id,subtitle:'Исполнитель',cover:resolveArtistSearchCover(id)});
    closeSearchPopover();
    openArtist(id);
  }else if(type==='global-artist'){
    const sep=String(id||'').indexOf('::');
    const gid=sep>=0?id.slice(0,sep):'';
    const gname=sep>=0?id.slice(sep+2):id;
    const hit=_globalSearchLastResult?.artists?.find(a=>String(a.id)===gid);
    recordSearchHistoryItem({key:`gartist:${gid||gname}`,type:'global-artist',id,title:gname,subtitle:'Исполнитель',cover:hit?.avatar||''});
    closeSearchPopover();
    openArtist(gname,{globalArtistId:gid});
  }else if(type==='global-album'){
    const hit=_globalSearchLastResult?.albums?.find(a=>String(a.id)===String(id));
    recordSearchHistoryItem({key:`galbum:${id}`,type:'global-album',id:String(id),title:hit?.title||'Альбом',subtitle:`${hit?.year?`${hit.year} · `:''}Альбом · ${hit?.artist||''}`,cover:hit?.cover||''});
    closeSearchPopover();
    openGlobalAlbum(id);
  }else if(type==='track'){
    const t=trackById(id);
    if(t){
      if(t.isGlobal)persistGlobalTrack(t);
      recordSearchHistoryItem({key:`track:${t.id}`,type:'track',id:t.id,title:t.title,subtitle:`Трек · ${t.artist||'StevsMedia'}`,cover:t.cover||'',explicit:Boolean(t.explicit),duration:t.duration});
      closeSearchPopover();
      playOrToggle(t.id,trackMatches.length?trackMatches:allTracks());
    }
  }else if(type==='album'){
    const t=trackById(id);
    if(t){
      recordSearchHistoryItem({key:`album:${t.id}`,type:'album',id:t.id,title:t.releaseTitle||t.album||t.title,subtitle:`${t.year?`${t.year} · `:''}Альбом · ${t.artist}`,cover:t.cover||''});
      closeSearchPopover();
      openAlbumTrackId=t.id;
      setPage('album');
    }
  }else if(type==='playlist'){
    const p=playlistById(id);
    if(p){
      const cov=p.cover||(p.trackIds||[]).map(trackById).find(x=>x?.cover)?.cover||'';
      recordSearchHistoryItem({key:`playlist:${p.id}`,type:'playlist',id:p.id,title:p.name,subtitle:`Плейлист · ${trackCountLabel((p.trackIds||[]).length)}`,cover:cov});
      closeSearchPopover();
      openPlaylistId=p.id;
      setPage('playlist');
    }
  }
}
function wireSearchPopoverEvents(pop,trackMatches=[]){
  pop.querySelector('#spClearAllBtn')?.addEventListener('click',e=>{e.stopPropagation();clearSearchHistory();});
  pop.querySelectorAll('[data-sp-tier]').forEach(btn=>{
    btn.onclick=e=>{
      e.stopPropagation();
      const nextTier=btn.dataset.spTier||'all';
      if(nextTier===_globalSearchTier)return;
      _globalSearchTier=nextTier;
      renderSearchPopover($('#globalSearch')?.value||'');
    };
  });
  pop.querySelectorAll('[data-sp-remove]').forEach(btn=>{
    btn.onclick=e=>{e.stopPropagation();removeSearchHistoryItem(btn.dataset.spRemove);};
  });
  pop.querySelectorAll('[data-sp-fav]').forEach(btn=>{
    btn.onclick=e=>{
      e.stopPropagation();
      const tid=btn.dataset.spFav;
      if(!tid)return;
      const tr=trackById(tid);
      if(tr?.isGlobal)persistGlobalTrack(tr);
      toggleFavoriteTrack(tid);
      const saved=state.favorites.includes(tid);
      btn.classList.toggle('is-saved',saved);
      btn.title=saved?'Убрать из любимых':'Добавить в любимые';
      btn.innerHTML=saved
        ? '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 12.5 10 17l8.5-9.5"></path></svg>'
        : '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M12 6v12M6 12h12"></path></svg>';
    };
  });
  pop.querySelectorAll('[data-sp-playlist]').forEach(btn=>{
    btn.onclick=e=>{
      e.stopPropagation();
      const tid=btn.dataset.spPlaylist;
      if(!tid)return;
      const tr=trackById(tid);
      if(tr?.isGlobal)persistGlobalTrack(tr);
      closeSearchPopover();
      openAddTrackDialog(tid);
    };
  });
  pop.querySelectorAll('.search-pop-row').forEach(rowEl=>{
    rowEl.querySelector('.search-pop-main')?.addEventListener('click',()=>{
      activateSearchResult(rowEl.dataset.spType,rowEl.dataset.spId,trackMatches);
    });
  });
}

// ─── Live Synced Lyrics Drawer (Bloodify-inspired karaoke LRC via LRCLIB) ───
let _lyricsActiveTrackId='';
let _lyricsLines=[];
let _lyricsLastActiveIdx=-1;

async function loadLyricsForCurrentTrack(force=false){
  const drawer=$('#lyricsDrawer');
  const body=$('#lyricsDrawerBody');
  const titleEl=$('#lyricsTrackTitle');
  const artistEl=$('#lyricsTrackArtist');
  if(!drawer||drawer.hidden||!body)return;
  const t=activeTrackId?trackById(activeTrackId):null;
  if(!t){
    if(titleEl)titleEl.textContent='Текст песни';
    if(artistEl)artistEl.textContent='Синхронные строки · LRCLIB';
    body.innerHTML='<p class="lyrics-empty">Включи любой трек, чтобы увидеть синхронный текст.</p>';
    _lyricsActiveTrackId='';
    _lyricsLines=[];
    return;
  }
  if(!force&&_lyricsActiveTrackId===t.id)return;
  _lyricsActiveTrackId=t.id;
  _lyricsLines=[];
  _lyricsLastActiveIdx=-1;
  if(titleEl)titleEl.textContent=t.title;
  if(artistEl)artistEl.textContent=t.artist||'StevsMedia';
  body.innerHTML='<div class="search-pop-loading"><span class="search-pop-spinner"></span><span>Ищем текст песни…</span></div>';

  let data=null;
  const apiBase=await resolveGlobalMusicApiBase();
  if(apiBase){
    try{
      const qs=new URLSearchParams({artist:t.artist||'',title:t.title||'',duration:String(Math.round(t.duration||0))});
      const r=await fetch(`${apiBase}/api/music/lyrics?${qs.toString()}`);
      if(r.ok)data=await r.json().catch(()=>null);
    }catch{}
  }
  if(!data?.found){
    try{
      const primaryArt=String(t.artist||'').split(/,\s*/)[0].trim();
      const qs=new URLSearchParams({artist_name:primaryArt,track_name:t.title||''});
      const r=await fetch(`https://lrclib.net/api/get?${qs.toString()}`);
      if(r.ok){
        const raw=await r.json().catch(()=>null);
        if(raw&&(raw.syncedLyrics||raw.plainLyrics)){
          const parsed=[];
          for(const ln of String(raw.syncedLyrics||'').split(/\r?\n/)){
            const ms=[...ln.matchAll(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g)];
            const txt=ln.replace(/\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g,'').trim();
            if(!ms.length||!txt)continue;
            for(const m of ms)parsed.push({timeSec:Number(m[1])*60+Number(m[2])+(m[3]?Number(m[3].padEnd(3,'0'))/1000:0),text:txt});
          }
          data={found:true,synced:parsed.sort((a,b)=>a.timeSec-b.timeSec),plain:raw.plainLyrics||''};
        }
      }
    }catch{}
  }
  if(_lyricsActiveTrackId!==t.id||drawer.hidden)return;
  if(!data||!data.found){
    body.innerHTML='<p class="lyrics-empty">Текст для этого трека пока не найден в базе LRCLIB.</p>';
    return;
  }
  if(Array.isArray(data.synced)&&data.synced.length){
    _lyricsLines=data.synced;
    body.innerHTML=_lyricsLines.map((ln,idx)=>`<button type="button" class="lyric-line" data-lyric-idx="${idx}" data-lyric-sec="${ln.timeSec}">${esc(ln.text)}</button>`).join('');
    body.querySelectorAll('[data-lyric-sec]').forEach(btn=>btn.onclick=()=>{
      const sec=Number(btn.dataset.lyricSec)||0;
      const rate=Number(audio.playbackRate)||1;
      try{audio.currentTime=sec*rate;}catch{}
      syncActiveLyricLine();
    });
    syncActiveLyricLine(true);
  }else if(data.plain){
    body.innerHTML=`<pre class="lyrics-plain">${esc(data.plain)}</pre>`;
  }
}

function syncActiveLyricLine(forceScroll=false){
  const drawer=$('#lyricsDrawer');
  if(!drawer||drawer.hidden||!_lyricsLines.length)return;
  const pos=effectiveCurrentTime(audio,activeTrackId?trackById(activeTrackId):null);
  let activeIdx=-1;
  for(let i=0;i<_lyricsLines.length;i++){
    if(_lyricsLines[i].timeSec<=pos+0.25)activeIdx=i;
    else break;
  }
  if(!forceScroll&&activeIdx===_lyricsLastActiveIdx)return;
  _lyricsLastActiveIdx=activeIdx;
  const body=$('#lyricsDrawerBody');
  if(!body)return;
  body.querySelectorAll('.lyric-line').forEach((el,i)=>{
    el.classList.toggle('is-active',i===activeIdx);
    el.classList.toggle('is-past',activeIdx>=0&&i<activeIdx);
    if(i===activeIdx)el.scrollIntoView({block:'center',behavior:'smooth'});
  });
}

$('#lyricsButton')?.addEventListener('click',e=>{
  e.stopPropagation();
  const drawer=$('#lyricsDrawer');
  const btn=$('#lyricsButton');
  if(!drawer)return;
  const willOpen=drawer.hidden;
  drawer.hidden=!willOpen;
  btn?.classList.toggle('selected',willOpen);
  btn?.setAttribute('aria-pressed',String(willOpen));
  if(willOpen)void loadLyricsForCurrentTrack(true);
});
$('#lyricsCloseBtn')?.addEventListener('click',()=>{
  const drawer=$('#lyricsDrawer');
  if(drawer)drawer.hidden=true;
  $('#lyricsButton')?.classList.remove('selected');
  $('#lyricsButton')?.setAttribute('aria-pressed','false');
});
window.addEventListener('stevsmedia:track-changed',()=>{
  if(!$('#lyricsDrawer')?.hidden)void loadLyricsForCurrentTrack(true);
});
document.querySelectorAll('#audioPlayer,#audioPlayerB').forEach(el=>{
  el.addEventListener('timeupdate',()=>syncActiveLyricLine(false));
});
function search(q){openSearchPopover();renderSearchPopover(q);}
const globalSearchEl=$('#globalSearch');
globalSearchEl?.addEventListener('focus',()=>openSearchPopover());
globalSearchEl?.addEventListener('click',()=>openSearchPopover());
globalSearchEl?.addEventListener('input',e=>{openSearchPopover();renderSearchPopover(e.target.value);});
globalSearchEl?.addEventListener('keydown',e=>{
  if(e.key==='Escape'){closeSearchPopover();globalSearchEl.blur();}
  else if(e.key==='Enter'){
    const first=$('#searchPopover .search-pop-row');
    if(first){e.preventDefault();first.querySelector('.search-pop-main')?.click();}
  }
});
globalSearchEl?.addEventListener('blur',()=>{
  setTimeout(()=>{
    const active=document.activeElement;
    if(!active?.closest?.('#searchPopover')&&!active?.closest?.('#globalSearchWrap')&&!active?.closest?.('.global-search')){
      closeSearchPopover();
    }
  },120);
});
$('#searchPopover')?.addEventListener('mousedown',e=>{
  if(e.target.closest('.search-pop-remove')||e.target.closest('#spClearAllBtn')||e.target.closest('.search-pop-act-btn')||e.target.closest('.search-pop-filter-btn'))e.preventDefault();
});
$('#globalSearchClear')?.addEventListener('click',e=>{
  e.stopPropagation();
  if(globalSearchEl){globalSearchEl.value='';globalSearchEl.focus();}
  renderSearchPopover('');
});
const dismissSearchOnOutside=e=>{
  const wrap=$('#globalSearchWrap')||$('.global-search');
  const pop=$('#searchPopover');
  const isOpen=Boolean((pop&&!pop.hidden)||wrap?.classList.contains('search-open')||document.body.classList.contains('search-popover-open'));
  if(!isOpen)return;
  if(!e.target?.closest?.('#searchPopover')&&!e.target?.closest?.('#globalSearchWrap')&&!e.target?.closest?.('.global-search')){
    closeSearchPopover({blurInput:true});
  }
};
document.addEventListener('pointerdown',dismissSearchOnOutside,true);
document.addEventListener('click',dismissSearchOnOutside,true);
window.addEventListener('resize',positionSearchPopover);
document.addEventListener('keydown',e=>{
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();
    globalSearchEl?.focus();
    openSearchPopover();
    return;
  }
  const tag=(e.target?.tagName||'').toUpperCase();
  if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||e.target?.isContentEditable)return;
  if(document.querySelector('dialog[open]'))return;
  const menu=$('#trackActionMenu');
  if(menu&&!menu.hidden)return;
  if(e.code==='Space'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
    e.preventDefault();
    $('#playBtn')?.click();
  }else if(e.key.toLowerCase()==='l'&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&activeTrackId){
    e.preventDefault();
    $('#playerFavorite')?.click();
  }else if(e.key.toLowerCase()==='m'&&!e.metaKey&&!e.ctrlKey&&!e.altKey){
    e.preventDefault();
    $('#volumeMuteBtn')?.click();
  }
});
renderQuick();renderQuickAccess();renderHomeRails();renderCatalog();renderPlaylistNav();renderLibrary();renderDiscoveryAlbums();renderBrowse();renderNowPlaying();syncOfflineStatusUi();void restoreOfflineTracks();
if(state.tracks.length){state.tracks=state.tracks.map(t=>({...t,objectUrl:null}));$('#playerTitle').textContent='Файлы сохранены в медиатеке';$('#playerArtist').textContent='Выбери их снова после перезапуска браузера';}
window.stevsPlayerApi={
  trackById,
  allTracks,
  playTrack:(id,arr,preserveQueue,options)=>playTrack(id,arr||allTracks(),preserveQueue,options),
  pauseLocal(){try{audio.pause();const b=$('#audioPlayerB');if(b&&b!==audio)b.pause();}catch{}syncMainPlayBtn(false);},
  resumeLocal(){if(audio.src){audio.play().catch(()=>toast('Нажми «Play», чтобы разрешить воспроизведение.'));}else if(activeTrackId){playTrack(activeTrackId,queue.length?queue.map(trackById).filter(Boolean):allTracks(),true,{_fromConnect:true});}},
  seekLocal(sec){const rate=Number(audio.playbackRate)||1;try{audio.currentTime=Math.max(0,Number(sec)||0)*rate;}catch{}},
  skipLocal(dir){skip(dir);},
  setVolumeLocal(val){const v=Math.max(0,Math.min(1,Number(val)||0.8));audio.volume=v;const bar=$('#volumeBar');if(bar){bar.value=String(v);bar.style.setProperty('--vol-progress',`${Math.round(v*100)}%`);}},
  getSnapshot(){
    const t=activeTrackId?trackById(activeTrackId):null;
    const dur=effectiveDuration(audio,t);
    const pos=effectiveCurrentTime(audio,t);
    return {
      track:t,
      trackId:t?.id||'',
      positionSec:Number.isFinite(pos)?pos:0,
      durationSec:Number.isFinite(dur)?dur:0,
      isPlaying:Boolean(t&&!audio.paused),
      volume:Number($('#volumeBar')?.value??audio.volume??0.8),
      shuffleMode,
      repeatMode,
      queueIds:Array.isArray(queue)?queue.slice(0,40):[]
    };
  },
  mirrorRemote(remote){
    if(!remote||!remote.track_id)return;
    const t=trackById(remote.track_id)||{
      id:remote.track_id,
      title:remote.track_title||'Трек',
      artist:remote.track_artist||'StevsMedia',
      album:remote.track_album||'StevsMedia',
      cover:/^(?:\.\/|https:\/\/|blob:|data:image\/(?:png|jpeg|jpg|webp|gif);base64,)/i.test(String(remote.track_cover||''))&&!/["'()\\<>]/.test(String(remote.track_cover||''))?String(remote.track_cover):'',
      duration:Number(remote.duration_sec)||0,
      art:0
    };
    if(activeTrackId!==t.id)setCurrentTrack(t);
    const dur=Number(remote.duration_sec)||Number(t.duration)||0;
    const pos=Math.max(0,Math.min(dur||9999,Number(remote.position_sec)||0));
    syncMainPlayBtn(Boolean(remote.is_playing));
    const sb=$('#seekBar');
    if(sb&&!isSeeking){
      sb.disabled=!(dur>0);
      const pct=dur>0?Math.min(100,(pos/dur)*100):0;
      sb.value=String(pct);
      sb.style.setProperty('--seek-progress',`${pct}%`);
    }
    if(!isSeeking)$('#currentTime').textContent=formatTime(pos);
    $('#duration').textContent=formatTime(dur);
    if(typeof remote.shuffle_mode==='number'&&remote.shuffle_mode>=0&&remote.shuffle_mode<=2&&remote.shuffle_mode!==shuffleMode){
      shuffleMode=remote.shuffle_mode;shuffled=shuffleMode>0;syncShuffleButton();
    }
    if(typeof remote.repeat_mode==='number'&&remote.repeat_mode>=0&&remote.repeat_mode<=2&&remote.repeat_mode!==repeatMode){
      repeatMode=remote.repeat_mode;syncRepeatButton();
    }
    $$('.track-row').forEach(r=>r.classList.toggle('is-audio-playing',Boolean(remote.is_playing)&&r.querySelector('[data-play-track]')?.dataset.playTrack===t.id));
    window.dispatchEvent(new CustomEvent('stevsmedia:playback-ui'));
  }
};
const hasSavedAuth=(()=>{try{const s=JSON.parse(localStorage.getItem('stevsmedia-auth-session')||'null');if(s?.access_token&&s?.user?.id)return true;const p=JSON.parse(localStorage.getItem('stevsmedia-user-profile-v1')||'null');return Boolean(p?.signedIn&&p?.email&&p.email!=='stevsone@stevsmedia.app');}catch{return false;}})();
const rememberedTrackId=hasSavedAuth?localStorage.getItem('stevsmedia-current-track-v1'):null;if(rememberedTrackId){const rememberedTrack=trackById(rememberedTrackId);if(rememberedTrack){queue=allTracks().map(t=>t.id);queueBase=[...queue];queueIndex=queue.indexOf(rememberedTrack.id);setCurrentTrack(rememberedTrack);if(rememberedTrack.src&&!/^(?:blob:|data:)/i.test(rememberedTrack.src)){audio.src=new URL(rememberedTrack.src,document.baseURI).href;audio.load();audio.pause();applyTrackRate(audio,rememberedTrack);}}}
void initializeCloudSession();
void hydrateUploadedTracks();
void resolveGlobalMusicApiBase().then(base=>{
  if(!base)return;
  void syncGlobalHomeFeed(false);
  void syncGlobalRecommendations(false);
  if(isTelegramAccountLinked())void pullLinkedTelegramDownloads();
});
setInterval(()=>{
  if(document.visibilityState!=='visible')return;
  if(isTelegramAccountLinked())void pullLinkedTelegramDownloads();
},25000);
if('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('./service-worker.js?v=196').catch(()=>{});
