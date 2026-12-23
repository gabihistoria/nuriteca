const f=document.getElementById("form"), erro=document.getElementById("erro");
function tipo(){ const v=f.tipo.value, pr=v==="premium", ap=v==="apoio";
  document.getElementById("tSobre").textContent=pr?"Sobre a assinatura":ap?"Sobre o apoio":"Sobre o match";
  document.getElementById("campoAluno").hidden=pr; f.aluno.required=!pr;
  f.aluno.previousElementSibling.textContent=ap?"Nome do professor que recebeu o apoio":"Nome do aluno do match";
  document.getElementById("checkD3").hidden=pr||ap; f.d3.required=!(pr||ap);
  document.getElementById("txtD2").textContent=pr?"Estou ciente de que, com a desistência, o Premium e os matches incluídos do ciclo são encerrados na hora.":ap?"Estou ciente de que, com a devolução, o valor integral volta para mim e o professor é avisado.":"Estou ciente de que, com o cancelamento, a conversa deste match será encerrada.";
  f.codigo.previousElementSibling.firstChild.textContent=pr?"Código do pagamento da assinatura ":ap?"Código do pagamento do apoio ":"Código do pagamento ou do match "; }
f.tipo.addEventListener("change",tipo); tipo();
f.addEventListener("submit",async ev=>{
  ev.preventDefault(); erro.textContent="";
  const d=Object.fromEntries(new FormData(f));
  if(d._honey) return;
  const falta=[...f.querySelectorAll("[required]")].find(el=>el.type==="checkbox"?!el.checked:!el.value.trim());
  if(falta){ erro.textContent=falta.type==="checkbox"?"Marque todas as declarações para enviar.":"Preencha todos os campos obrigatórios."; falta.focus(); return; }
  if(!/^\S+@\S+\.\S+$/.test(d.email)){ erro.textContent="Confira o e-mail."; f.email.focus(); return; }
  const pago=new Date(d.data+"T12:00:00"), dias=Math.floor((Date.now()-pago)/864e5);
  if(dias<0){ erro.textContent="A data do pagamento está no futuro."; f.data.focus(); return; }
  const n=new Date(), protocolo="CAN-"+n.getFullYear()+String(n.getMonth()+1).padStart(2,"0")+String(n.getDate()).padStart(2,"0")+"-"+Math.random().toString(36).slice(2,7).toUpperCase();
  const prazo=dias<=7?"Dentro dos 7 dias ("+dias+" dia(s) desde o pagamento)":"FORA dos 7 dias ("+dias+" dias desde o pagamento)";
  const bt=document.getElementById("enviar"), rot=bt.textContent; bt.disabled=true; bt.textContent="Enviando…"; erro.textContent="";
  const ct=new AbortController(), tm=setTimeout(()=>ct.abort(),90000);
  try{ const res=await fetch("https://formsubmit.co/ajax/nuriteca@gabihistoria.com.br",{method:"POST",signal:ct.signal,headers:{"Content-Type":"application/json","Accept":"application/json"},
    body:JSON.stringify({protocolo,tipo:{premium:"Assinatura Premium",apoio:"Apoio (gorjeta)"}[d.tipo]||"Match",prazo,nome:d.nome,email:d.email,telefone:d.telefone||"-",aluno:d.aluno||"-",data_pagamento:d.data,valor:d.valor,forma_pagamento:d.meio,codigo:d.codigo||"-",motivo:d.motivo,justificativa:d.justificativa||"(não preenchida)",declaracoes:"aceitas em "+n.toLocaleString("pt-BR"),
      _subject:"Candeia · Cancelamento "+({premium:"Premium",apoio:"apoio"}[d.tipo]||"match")+" · "+protocolo+" · "+d.nome,_replyto:d.email,_template:"table",_captcha:"false",_honey:d._honey||""})});
    const j=await res.json(); if(!res.ok||String(j.success)!=="true") throw new Error(j.message||res.status);
  }catch(e){ console.error("FormSubmit:",e); clearTimeout(tm); bt.disabled=false; bt.textContent=rot;
    erro.textContent="Não conseguimos confirmar o envio. Seus dados continuam na tela: tente de novo ou escreva para nuriteca@gabihistoria.com.br."; erro.scrollIntoView({block:"center"}); return; }
  clearTimeout(tm); bt.disabled=false; bt.textContent=rot;
  document.getElementById("protocolo").textContent=protocolo;
  document.getElementById("emailOk").textContent=d.email;
  f.hidden=true; const p=document.getElementById("pronto"); p.hidden=false; p.focus(); p.scrollIntoView({behavior:"smooth",block:"start"});
});
