/* GPL-2.0-or-later */
importScripts('cron-engine.js?ver=1.2.0');
self.onmessage=event=>{try{self.postMessage({ok:true,result:self.TCDTCron.calculate(event.data)});}catch(e){self.postMessage({ok:false,error:e.message});}};
