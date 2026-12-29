/* 계산을 화면 뒤에서 하는 일꾼 : 화면과 똑같은 계산 파일을 읽고 결과만 돌려줌 */
self.window=self;
(function(){var n=function(){};self.document={readyState:'loading',addEventListener:n,removeEventListener:n,getElementById:function(){return null},querySelector:function(){return null},querySelectorAll:function(){return[]},currentScript:null,documentElement:{style:{},classList:{add:n,remove:n,toggle:n,contains:n}},body:null};
self.matchMedia=self.matchMedia||function(){return{matches:false,addEventListener:n,addListener:n}}})();
importScripts(encodeURI('엔진묶음.js'),encodeURI('예시가족.js'),'app.js');
self.onmessage=function(e){var d=e.data;try{self.postMessage({k:d.k,r:self.ISV2_UI.bg(JSON.parse(d.st),d.q)})}catch(x){self.postMessage({k:d.k,err:String(x&&x.message||x)})}};
self.postMessage({ready:1});
