/* Statistik pengunjung: lokasi GPS hanya dikirim setelah izin lokasi browser diberikan. */
(function(){
  /* Bersihkan tombol GPS melayang dari versi lama yang mungkin masih tersimpan di browser. */
  document.getElementById("cabai-gps-optin")?.remove();
  document.getElementById("cabai-stats-consent")?.remove();
  const cfg=window.CABAI_STATS_CONFIG||{};
  if(!cfg.url||!cfg.anonKey||cfg.url.includes("PROJECT_ID")||cfg.anonKey==="ISI_SUPABASE_ANON_KEY") return;
  if(!navigator.geolocation) return;
  const path=location.pathname.slice(0,160)||"/";
  const sessionKey="cabai_gps_recorded_session_v2";
  if(sessionStorage.getItem(sessionKey)==="yes") return;

  const load=()=>new Promise((resolve,reject)=>{
    if(window.supabase?.createClient) return resolve(window.supabase);
    const s=document.createElement("script");
    s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    s.onload=()=>resolve(window.supabase);
    s.onerror=reject;
    document.head.appendChild(s);
  });

  async function save(loc){
    try{
      if(!loc||!Number.isFinite(Number(loc.latitude))||!Number.isFinite(Number(loc.longitude))) return;
      const db=await (async()=>{const lib=await load();return lib.createClient(cfg.url,cfg.anonKey);})();
      const lat=Number(Number(loc.latitude).toFixed(7));
      const lon=Number(Number(loc.longitude).toFixed(7));
      const {error}=await db.from("visitor_stats").insert({
        country:String(loc.country||"Tidak diketahui").slice(0,80),
        region:String(loc.region||"Tidak diketahui").slice(0,100),
        city:String(loc.city||"").slice(0,100),
        latitude_approx:lat,
        longitude_approx:lon,
        method:"gps",
        accuracy_m:Number.isFinite(Number(loc.accuracy))?Math.round(Number(loc.accuracy)):null,
        page_path:path
      });
      if(!error) sessionStorage.setItem(sessionKey,"yes");
    }catch(e){
      /* Kegagalan statistik tidak boleh mengganggu fungsi website. */
    }
  }

  function requestLocation(){
    navigator.geolocation.getCurrentPosition(async p=>{
      const loc={
        latitude:p.coords.latitude,
        longitude:p.coords.longitude,
        accuracy:p.coords.accuracy,
        country:"Indonesia",
        region:"Wilayah GPS",
        city:""
      };
      try{
        const url="https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat="+
          encodeURIComponent(loc.latitude)+"&lon="+encodeURIComponent(loc.longitude)+"&accept-language=id";
        const response=await fetch(url,{headers:{"Accept":"application/json"}});
        if(response.ok){
          const data=await response.json();
          const a=data.address||{};
          loc.city=a.city||a.town||a.village||a.suburb||a.city_district||"";
          loc.region=a.state||a.county||a.state_district||"Indonesia";
          loc.country=a.country||"Indonesia";
        }
      }catch(e){}
      await save(loc);
    },()=>{
      /* Jika izin ditolak atau lokasi gagal diperoleh, tidak ada lokasi yang disimpan. */
    },{enableHighAccuracy:true,timeout:30000,maximumAge:0});
  }

  if(document.readyState==="loading"){
    document.addEventListener("DOMContentLoaded",requestLocation,{once:true});
  }else{
    requestLocation();
  }
})();