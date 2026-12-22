(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const {chapters, nodes, edges, sources} = JSON.parse($("data").textContent);
  const byId = new Map(nodes.map(node => [node.id, node]));
  const pad = n => String(n).padStart(2, "0");
  const html = text => String(text).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
  const times = (count, draw) => Array.from({length:count}, (_,i) => draw(i)).join("");
  const icons = {
    engine: `<path d="M-31 23h62v4h-62zM-28 18h56v5h-56zM-28-19h56v4h-56zM-23-23h46v4h-46z"/>
      ${times(6,i=>`<path transform="translate(${i*9-22.5},0)" d="M-3-15v33h6v-33M0-15v33M-2-23v-5h4v5"/>`)}
      ${times(6,i=>`<path transform="translate(0,${i*5-11})" d="M-27 0h54v1h-54z"/>`)}
      <path d="M-31-12v27h4M28-11h4V8h-4M-11-28v-4h22v4"/> `,
    tape: `<rect x="-32" y="-19" width="64" height="43" rx="3"/>
      ${[-15,15].map(x=>`<g transform="translate(${x},-4)"><circle r="12"/><circle r="9"/><circle r="2"/>${times(6,i=>`<circle transform="rotate(${i*60})" cx="0" cy="6" r="1.7" fill="currentColor"/>`)}</g>`).join("")}
      <path d="M-26 1L-14 14H14L26 1M-31 18h62M-6 10H6v4H-6zM-27 21h7m3 0h3m28 0h13M-24-23h48"/> `,
    rack: `<path d="M-31 23l44 6 18-8v-39l-18-9-44 5zM13-27v56M-31-16l44-4 18 7M-31 17l44 5 18-7"/>
      ${times(4,i=>`<path d="M${-23+i*10} -22v46M${-21+i*10} -23v47"/>`)}
      ${times(8,i=>`<path stroke-dasharray="2 2" d="M-28 ${i*4-12}l39 ${i-3}m5 0 13 ${3-i}"/>`)}
      <path d="M19-17v42m6-39v36"/> `,
    globe: `<circle r="28"/><ellipse rx="15" ry="28"/><ellipse rx="27" ry="10"/>
      <path d="M0-28v56M-28 0h56M-22-17q22 9 44 0M-22 17q22-9 44 0"/>
      <path d="M7 6l27 10-11 3 6 11-5 3-6-11-6 8z" fill="var(--paper)"/>`
  };

  let chapter = 1, selected, matches, corrected = false, verdict = "";
  const visible = () => nodes.filter(n => n.chapter <= chapter);
  const currentEdges = () => edges.filter(e => e.chapter <= chapter);
  const nodeLabel = n => n.id === "error" && corrected ? "Withdrawn" : n.label;

  function link(e, reveal) {
    const a=byId.get(e.from), b=byId.get(e.to);
    const bend = {computation:-34,machines:-50,computing:-36,describes:37,
      supports: e.from==="news"?158:73,contradiction:-45,collaborated:18}[e.label || e.kind] || 0;
    const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
    const x=(a.x+b.x)/2-bend*dy/len,y=(a.y+b.y)/2+bend*dx/len;
    const active = selected === a || selected === b;
    const cls = e.kind==="contradiction" ? "conflict" : reveal&&e.chapter===chapter ? "draw" : "";
    return `<path class="edge ${matches && !matches.has(a.id) && !matches.has(b.id)?"fade":""} ${active?"selected":""} ${cls}" ${cls==="draw"?'pathLength="1"':""} d="M${a.x} ${a.y} Q${x} ${y} ${b.x} ${b.y}"/>`;
  }

  function marker(n,reveal) {
    const topic=n.kind==="topic", r=topic?(chapter===1?58:32):13;
    const active=selected===n && matches?.size!==0;
    const muted=matches && !matches.has(n.id);
    const mark=topic
      ? `<g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="1.45" transform="scale(${r/44})">${icons[n.icon]}</g>`
      : n.kind==="inference" ? '<path d="M0-7L7 0 0 7 -7 0Z" fill="currentColor"/>' : '<circle r="4.5" fill="currentColor"/>';
    return `<g role="button" aria-pressed="${active}" aria-label="${html(nodeLabel(n))}, ${n.year}" tabindex="0" data-id="${n.id}"
        transform="translate(${n.x},${n.y})" class="${topic?"topic":""} ${active?"active":muted?"fade":""}">
      <g class="${reveal&&n.chapter===chapter?"emerge":""}">
        <circle r="${r+6}" class="ring"/><circle r="${r}" class="disc"/>${mark}
        <text y="${r+(chapter===1?34:23)}">${html(nodeLabel(n))}</text>
        ${chapter===1?`<text class="year" y="${r+56}">${n.year}</text>`:""}
      </g></g>`;
  }

  function evidence() {
    const n=selected, [name,url]=sources[n.source];
    const label = n.id==="error" && corrected ? "Corrected claim" : n.kind;
    const detail = n.id==="error" && corrected
      ? "We withdrew this claim. Colossus was operating by 1944. ENIAC’s unveiling in 1946 is still in the record."
      : n.detail;
    $("evidence").innerHTML=`<h2>${html(n.label)} <span class="mono">${n.year} · ${label}</span></h2>
      <p>${html(detail)}</p>${url?`<a href="${html(url)}" target="_blank" rel="noopener noreferrer">Source · ${html(name)} ↗</a>`:'<small>Example for review · No independent source</small>'}`;
    const neighbours=currentEdges().filter(e=>e.from===n.id||e.to===n.id);
    const select=document.createElement("select");
    select.setAttribute("aria-label","Follow a connection from "+n.label);
    select.add(new Option("Follow a link ("+neighbours.length+")",""));
    for (const edge of neighbours) {
      const other=byId.get(edge.from===n.id?edge.to:edge.from);
      const arrow=edge.from===n.id?" → ":" ← ";
      select.add(new Option(edge.kind+arrow+nodeLabel(other),other.id));
    }
    const group=document.createElement("span");
    group.className="connections";
    group.append(select);
    $("evidence").append(group);
    select.onchange=()=>{
      if (!select.value) return;
      choose(select.value, true);
      $("evidence").querySelector("select").focus({preventScroll:true});
    };
  }

  function draw(reveal=false, center=true) {
    const items=visible(), links=currentEdges();
    $("counts").textContent=`${items.length} nodes · ${links.length} edges`;
    $("canvas").classList.toggle("dense",chapter>1);
    $("map").innerHTML=links.map(e=>link(e,reveal)).join("")+
      `<g class="${chapter===1?"sparse":""}">${items.map(n=>marker(n,reveal)).join("")}</g>`;
    const ticks=$("ticks");
    const years=[...new Set(items.map(n=>n.year))].sort((a,b)=>a-b);
    ticks.innerHTML=years.map(year=>{
      const labels=items.filter(n=>n.year===year).map(n=>n.label);
      return `<button data-year="${year}" aria-pressed="${year===selected.year}" title="${html(labels.join(" / "))}">${year}</button>`;
    }).join("");
    if(center) {
      const t=ticks.querySelector('[aria-pressed=true]');
      ticks.scrollLeft+=t.getBoundingClientRect().left-ticks.getBoundingClientRect().left+(t.offsetWidth-ticks.clientWidth)/2;
      $("canvas").scrollLeft=selected.x*$("map").clientWidth/800-$("canvas").clientWidth/2;
    }
    if (matches && !matches.size) {
      $("evidence").innerHTML="<h2>No matching notes</h2><p>Try a different word or clear your search.</p>";
    } else evidence();
  }

  function choose(id, fromKey=false) {
    if (chapter===4 && matches && matches.size===0) {
      $("activity").querySelector("input").value="";
      $("activity").querySelector("p").textContent="Local text search · No model calls";
      matches=null;
    }
    selected=byId.get(id);
    draw(false,fromKey);
    if(fromKey) $("map").querySelector('[aria-pressed=true]').focus({preventScroll:true});
  }
  $("map").onclick=e=>{
    const target=e.target.closest("[data-id]");
    if(target) choose(target.dataset.id);
  };
  $("map").onkeydown=e=>{
    if(["Enter"," "].includes(e.key)) {
      e.preventDefault();
      choose(e.target.dataset.id,true);
    }
  };
  $("ticks").onclick=e=>{
    const year=Number(e.target.dataset.year);
    if(!year) return;
    const items=visible().filter(n=>n.year===year);
    choose(items[(items.indexOf(selected)+1)%items.length].id);
    $("canvas").scrollLeft=selected.x*$("map").clientWidth/800-$("canvas").clientWidth/2;
    $("ticks").querySelector('[aria-pressed=true]').focus({preventScroll:true});
  };

  function activity() {
    const box=$("activity");
    box.replaceChildren();
    function options(labels, act, initial) {
      box.innerHTML="<div>"+labels.map(text=>`<button>${html(text)}</button>`).join("")+'</div><p role="status"></p>';
      const buttons=[...box.querySelectorAll("button")];
      function toggle(i) {
        buttons.forEach((b,j)=>b.setAttribute("aria-pressed",j===i));
        box.querySelector("p").textContent=act(i);
        draw();
      }
      buttons.forEach((b,i)=>b.onclick=()=>toggle(i));
      if(initial!==undefined) toggle(initial);
    }
    if(chapter===4) {
      box.innerHTML='<input type="search" aria-label="Search example notes" placeholder="Search these notes…"><p role="status">Local text search · No model calls</p>';
      box.firstChild.oninput=e=>{
        const q=e.target.value.trim().toLowerCase();
        const results=visible().filter(n=>(n.label+" "+n.detail+" "+n.year).toLowerCase().includes(q));
        matches=q?new Set(results.map(n=>n.id)):null;
        box.lastChild.textContent=q?`${results.length} matching notes`:"Local text search · No model calls";
        selected=results[0]||byId.get("bit");
        draw();
      };
    }
    if(chapter===5) {
      options(["Apply correction","Undo"], i=>{
        corrected=i===0;
        selected=byId.get("error");
        return corrected?"Claim withdrawn. Its history stays visible.":"The old claim is back for comparison.";
      },corrected?0:undefined);
    }
    if(chapter===6) {
      options(["Programmed","Electronic","General-purpose"], i=>{
        selected=byId.get(["z3","colossus","eniac"][i]);
        matches=new Set([selected.id]);
        return ["Z3 read a program from punched film.","Colossus used electronics to help break codes.","ENIAC could solve a range of numerical problems."][i];
      });
    }
    if(chapter===7) {
      options(["One claim","Keep separate"], i=>{
        verdict=i===0?"one":"two";
        selected=byId.get(i===0?"note":"program");
        matches=new Set(["note","program"]);
        return i===0?"Recorded for this tour. The two notes support one claim from one source.":"Recorded for this tour. Both notes remain. Check their shared source before counting witnesses.";
      },verdict?Number(verdict==="two"):undefined);
    }
    if(chapter===8) {
      box.innerHTML='<a href="https://github.com/olenive/epimemer#install" target="_blank" rel="noopener noreferrer">Set up Epimemer ↗</a>';
      if(verdict) box.innerHTML+=`<p>Review log · ${verdict==="one"?"One claim":"Kept separate"} · Note G</p>`;
    }
  }

  function show(number) {
    chapter=number;
    const c=chapters[number-1];
    selected=byId.get(c.focus);
    matches=null;
    if(chapter<5) corrected=false;
    if(chapter<7) verdict="";
    $("kicker").textContent=pad(chapter)+" / "+c.name;
    $("heading").textContent=c.title;
    $("body").textContent=c.body;
    $("lesson").textContent=c.lesson;
    $("hint").innerHTML='<svg viewBox="0 0 24 24"><path d="M4 3l15 9-7 1-3 7zM14 15l5 6"/></svg>'+html(c.action);
    $("page").textContent=pad(chapter)+" / 08";
    $("prev").disabled=chapter===1;
    $("next").firstChild.textContent=chapter===8?"Restart":"Next";
    for(const id of ["index","progress"]) {
      [...$(id).children].forEach((b,i)=>{
        if(i+1===chapter) b.setAttribute("aria-current","step");
        else b.removeAttribute("aria-current");
        b.classList.toggle("past",i+1<chapter);
      });
    }
    draw(true);
    activity();
    window.scrollTo(0,0);
  }
  function navigate(n) {
    if($("menu").open) $("menu").close();
    if(n===chapter || n<1 || n>8) return;
    location.hash="chapter-"+n;
  }
  const route=()=>show(Number(/^#chapter-([1-8])$/.exec(location.hash)?.[1])||1);
  window.onhashchange=()=>{
    if ($("scene").open) $("scene").close();
    if ($("menu").open) $("menu").close();
    route();
  };
  for(const id of ["index","progress"]) {
    chapters.forEach((c,i)=>{
      const b=document.createElement("button");
      b.title=pad(i+1)+"  "+c.name;
      b.setAttribute("aria-label",b.title);
      if(id==="index") b.textContent=b.title;
      b.onclick=()=>navigate(i+1);
      $(id).append(b);
    });
  }
  $("prev").onclick=()=>navigate(chapter-1);
  $("next").onclick=()=>navigate(chapter%8+1);
  $("contents").onclick=()=>$("menu").showModal();
  for(const b of document.querySelectorAll(".close")) b.onclick=()=>b.closest("dialog").close();
  $("full").hidden=!document.fullscreenEnabled;
  $("full").onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();
  window.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey||["INPUT","SELECT"].includes(e.target.tagName)||document.querySelector("dialog[open]"))return;
    if(["ArrowLeft","ArrowRight","Home","End"].includes(e.key)) {
      e.preventDefault();
      navigate({ArrowLeft:chapter-1,ArrowRight:chapter+1,Home:1,End:8}[e.key]);
    }
  };
  const scene=$("scene"), viewer=scene.querySelector("iframe");
  $("bevy").hidden=location.protocol==="file:"||!document.querySelector('meta[name="bevy-bundle"]');
  $("bevy").onclick=()=>{
    scene.showModal();
    $("loading").hidden=false;
    viewer.onload=()=>{
      $("loading").hidden=true;
      viewer.focus();
    };
    viewer.src="./index.html?tour="+chapter+"&focus="+encodeURIComponent(selected.id);
  };
  scene.onclose=()=>viewer.removeAttribute("src");
  route();
})();
