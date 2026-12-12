function show(enabled){if(enabled)document.querySelector('p').textContent='Расширение включено. Открой серию на AnimeLib и нажми AE в правом верхнем углу плеера.'}
document.querySelector('button').onclick=()=>webkit.messageHandlers.controller.postMessage('open-preferences');
