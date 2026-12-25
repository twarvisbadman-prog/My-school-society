(()=>{const root=document.documentElement,btn=document.getElementById('themeToggle'),icon=document.getElementById('themeIcon');
const sync=()=>{if(icon)icon.className=root.getAttribute('data-theme')==='dark'?'fas fa-sun':'fas fa-moon'};
btn&&btn.addEventListener('click',()=>{const next=root.getAttribute('data-theme')==='dark'?'light':'dark';root.setAttribute('data-theme',next);try{localStorage.setItem('sh-theme',next)}catch(e){}sync()});sync()})();
