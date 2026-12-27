/* GPL-2.0-or-later */
importScripts('vendor/yaml.min.js?ver=2.8.2','docker-engine.js?ver=1.2.0');
self.onmessage=event=>{try{self.postMessage({ok:true,result:self.TCDTDocker.analyze(event.data)});}catch(e){self.postMessage({ok:false,error:e instanceof self.TCDTDocker.InputError?e.message:'Analysis failed. Check the supported syntax and processing limits. Source values are withheld.'});}};
