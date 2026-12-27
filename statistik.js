/* Statistik wilayah pengunjung — Supabase. GPS presisi hanya disimpan setelah persetujuan eksplisit. */
(function(){
  const cfg=window.CABAI_STATS_CONFIG||{};
  if(!cfg.url||!cfg.anonKey||cfg.url.includes("PROJECT_ID")||cfg.anonKey==="ISI_SUPABASE_ANON_KEY") return;
  const load=()=>new Promise((resolve,reject)=>{
    if(window.supabase?.createClient) return resolve(window.supabase);
    const s=document.createElement("script");s.src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    s.onload=()=>resolve(window.supabase);s.onerror=reject;document.head.appendChild(s);
  });
  const path=location.pathname.slice(0,160)||"/";
  const key="cabai_stats_consent_v1";
  function notice(){
    if(localStorage.getItem(key)!=="yes"){
      const box=document.createElement("aside");
      box.id="cabai-stats-consent";
      box.style.cssText="position:fixed;z-index:9999;left:12px;right:12px;bottom:12px;max-width:620px;margin:auto;background:#fff;border:1px solid #cfe2d0;border-radius:16px;padding:15px;box-shadow:0 8px 32px #173c2930;font:13px/1.5 system-ui;color:#183326";
      box.innerHTML='<strong>Statistik wilayah pengunjung</strong><p style="margin:6px 0 12px">Kami ingin menghitung kunjungan dan melihat persebaran wilayah secara perkiraan. IP diproses layanan perkiraan lokasi pihak ketiga dan tidak disimpan di database kami. GPS hanya dipakai jika Anda mengizinkan; koordinat presisi dipakai sementara untuk mengenali wilayah, lalu dibulatkan sebelum disimpan.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button id="cabai-stats-yes" style="background:#187443;color:white;border:0;border-radius:9px;padding:10px 13px;font-weight:700">Setuju statistik wilayah</button><button id="cabai-stats-no" style="background:#eef4ee;color:#244b30;border:0;border-radius:9px;padding:10px 13px">Tidak ikut</button></div>';
      document.body.appendChild(box);
      box.querySelector("#cabai-stats-yes").onclick=()=>{localStorage.setItem(key,"yes");box.remove();recordIP();addGPSButton();};
      box.querySelector("#cabai-stats-no").onclick=()=>{localStorage.setItem(key,"no");box.remove();};
    } else if(localStorage.getItem(key)==="yes") recordIP();
  }
  async function client(){const lib=await load();return lib.createClient(cfg.url,cfg.anonKey);}
  async function save(loc,method){
    try{
      if(!loc||!Number.isFinite(Number(loc.latitude))||!Number.isFinite(Number(loc.longitude))) return;
      const precision=method==="gps"?7:2;
      const lat=Number(Number(loc.latitude).toFixed(precision)),lon=Number(Number(loc.longitude).toFixed(precision));
      const db=await client();
      await db.from("visitor_stats").insert({
        country:String(loc.country||"Tidak diketahui").slice(0,80),
        region:String(loc.region||"Tidak diketahui").slice(0,100),
        city:String(loc.city||"").slice(0,100),
        latitude_approx:lat,longitude_approx:lon,
        method:method,accuracy_m:method==="gps"&&Number.isFinite(Number(loc.accuracy))?Math.round(Number(loc.accuracy)):null,page_path:path
      });
    }catch(e){/* Statistik gagal tidak boleh mengganggu website. */}
  }
  async function recordIP(){
    try{
      const r=await fetch("https://ipwho.is/?fields=success,country,region,city,latitude,longitude",{cache:"no-store"});
      const d=await r.json();
      if(d.success) await save({country:d.country,region:d.region,city:d.city,latitude:d.latitude,longitude:d.longitude},"ip");
    }catch(e){}
  }
  function addGPSButton(){
    if(localStorage.getItem(key)!=="yes"||!navigator.geolocation||document.getElementById("cabai-gps-optin"))return;
    const b=document.createElement("button");b.id="cabai-gps-optin";b.type="button";b.textContent="Bagikan lokasi lebih akurat (opsional)";
    b.style.cssText="position:fixed;z-index:9998;right:12px;bottom:12px;background:#fff;color:#187443;border:1px solid #b9d8c0;border-radius:999px;padding:10px 13px;font:700 12px system-ui;box-shadow:0 4px 16px #173c2920";
    b.onclick=()=>{
      b.disabled=true;b.textContent="Meminta izin lokasi…";
      navigator.geolocation.getCurrentPosition(async p=>{
        const lat=p.coords.latitude,lon=p.coords.longitude;
        let loc={latitude:lat,longitude:lon,country:"Indonesia",region:"Wilayah GPS",city:""};
        try{
          const r=await fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat="+encodeURIComponent(lat)+"&lon="+encodeURIComponent(lon)+"&accept-language=id");
          const d=await r.json(),a=d.address||{};
          loc.accuracy=p.coords.accuracy;
          loc.city=a.city||a.town||a.village||a.suburb||a.city_district||"";
          loc.region=a.state||a.county||a.state_district||"Indonesia";
          loc.country=a.country||"Indonesia";
        }catch(e){}
        await save(loc,"gps");b.textContent="Lokasi GPS akurat telah dibagikan";b.disabled=true;
      },()=>{b.disabled=false;b.textContent="Izin lokasi tidak diberikan — coba lagi";},{enableHighAccuracy:true,timeout:30000,maximumAge:0});
    };
    document.body.appendChild(b);
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>{notice();addGPSButton();});
  else {notice();addGPSButton();}
})();