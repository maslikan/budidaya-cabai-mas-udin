/* Statistik pengunjung memakai koordinat yang sudah dipakai Ringkasan Cuaca.
   Tidak meminta GPS kedua kali dan tidak menampilkan tombol/pop-up tambahan. */
(function(){
  document.getElementById("cabai-gps-optin")?.remove();
  document.getElementById("cabai-stats-consent")?.remove();
  const cfg=window.CABAI_STATS_CONFIG||{};
  if(!cfg.url||!cfg.anonKey||!window.supabase?.createClient) return;
  const path=location.pathname.slice(0,160)||"/";
  const sessionKey="cabai_weather_visit_recorded_v1";
  if(sessionStorage.getItem(sessionKey)==="yes") return;
  const db=window.supabase.createClient(cfg.url,cfg.anonKey);
  let saving=false;

  async function saveWeather(detail){
    if(saving||sessionStorage.getItem(sessionKey)==="yes") return;
    const lat=Number(detail?.lat),lon=Number(detail?.lon);
    if(!Number.isFinite(lat)||!Number.isFinite(lon)||lat < -90||lat > 90||lon < -180||lon > 180) return;
    saving=true;
    try{
      const {error}=await db.from("visitor_stats").insert({
        country:"Indonesia",
        region:"Lokasi Ringkasan Cuaca",
        city:String(detail.label||"").replace(/^📍\s*/,"").slice(0,100),
        latitude_approx:Number(lat.toFixed(4)),
        longitude_approx:Number(lon.toFixed(4)),
        method:"weather",
        accuracy_m:null,
        page_path:path
      });
      if(!error) sessionStorage.setItem(sessionKey,"yes");
      else console.warn("Statistik pengunjung tidak tersimpan:",error.message);
    }catch(e){console.warn("Statistik pengunjung gagal:",e);}
    finally{saving=false;}
  }

  window.addEventListener("cabai:weather-location",e=>saveWeather(e.detail));
  if(window.CABAI_WEATHER_LOCATION) saveWeather(window.CABAI_WEATHER_LOCATION);
  // Jika cuaca memakai cache, event awal mungkin terjadi sebelum statistik.js dimuat.
  try{
    const cached=JSON.parse(localStorage.getItem("cuaca_cache_v1")||"null");
    if(cached&&cached.data&&Number.isFinite(Number(cached.lat))&&Number.isFinite(Number(cached.lon))){
      saveWeather({lat:cached.lat,lon:cached.lon,label:cached.label||""});
    }
  }catch(e){}
})();