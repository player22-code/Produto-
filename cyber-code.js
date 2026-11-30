// Trechos públicos selecionados de player22-code/nosso-namoro. Sem chaves, credenciais ou dados pessoais.
export const MODULES = [
  {
    "title": "Autenticação",
    "category": "OAuth / Google",
    "description": "O botão de login inicia a autenticação pelo Google. O site recebe o retorno da sessão. Nenhuma chave ou dado pessoal está sendo exibido.",
    "code": "botao('login-google',async()=>{if(!db)return;const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo}});if(error)throw error;});"
  },
  {
    "title": "Conexão do casal",
    "category": "Código / Convite",
    "description": "A pessoa digita o código de outra conta. O site envia uma solicitação de conexão e atualiza a lista de pedidos; nenhum código pessoal real aparece aqui.",
    "code": "botao('enviar-pedido',async()=>{await rpc('enviar_solicitacao',{codigo_digitado:$('codigo-outra-pessoa').value.trim()});$('codigo-outra-pessoa').value='';aviso('Solicitação enviada! ❤️');await carregarPedidos();});"
  },
  {
    "title": "Galeria",
    "category": "Storage / Fotos",
    "description": "A função reaproveita downloads pendentes e evita pedidos duplicados. As fotos são obtidas pelo aplicativo autorizado; este terminal não mostra fotos nem dados de usuários.",
    "code": "function nhBaixarFoto(path){\n if(nhFotosPendentes.has(path))return nhFotosPendentes.get(path);\n const tarefa=db.storage.from('fotos-privadas').download(path);\n const promessa=Promise.resolve(tarefa).finally(()=>{if(nhFotosPendentes.get(path)===promessa)nhFotosPendentes.delete(path)});\n nhFotosPendentes.set(path,promessa);return promessa;\n}"
  },
  {
    "title": "História",
    "category": "Cronômetro / Tempo",
    "description": "A data inicial do casal é usada para calcular o tempo decorrido e atualizar os contadores de dias, horas, minutos e segundos.",
    "code": "function updateTime(){if(!story||current()!==story)return;const d=historiaAtual?.data_inicio,ms=validDate(d)?Math.max(0,Date.now()-new Date(d).getTime()):null;by('nh-clean-couple').textContent=(historiaAtual.meu_nome||'Você')+' + '+(historiaAtual.parceiro_nome||'Seu amor')+' ♡';by('nh-clean-since').textContent=validDate(d)?'Desde '+dateFmt(d):'Defina a data de início';const n=(id)=>Number(by(id)?.textContent)||0;const word=(v,s,p)=>v+' '+(v===1?s:p);by('nh-clean-duration').textContent=ms===null?'Nossa história ♡':[word(n('anos'),'ano','anos'),word(n('meses'),'mês','meses'),word(n('dias'),'dia','dias')].join(', ').replace(/, ([^,]+)$/,' e $1');for(const [id,div] of [['days',86400000],['hours',3600000],['minutes',60000],['seconds',1000]])by('nh-clean-'+id).textContent=ms===null?'—':Math.floor(ms/div).toLocaleString('pt-BR')}"
  },
  {
    "title": "Quiz do amor",
    "category": "JavaScript / Pontuação",
    "description": "Cada acerto equivale a vinte por cento. O resultado muda a mensagem e exibe quantas respostas foram acertadas.",
    "code": "function quizResultado(acertos){const porcentagem=acertos*20;const frase=acertos===5?'Almas conectadas! Vocês se conhecem demais! 💞':acertos>=4?'Que sintonia linda! 💖':acertos>=3?'O amor está no caminho certo! 🌷':acertos>=1?'Ainda há muito para descobrir juntos! 💌':'Toda história tem novas descobertas! ✨';quizUltimoResultado={acertos,porcentagem,frase};$('quiz-resultado-numero').textContent=porcentagem+'%';$('quiz-resultado-frase').textContent=frase;$('quiz-resultado-detalhe').textContent='Você acertou '+acertos+' de 5 respostas e errou '+(5-acertos)+'.';$('quiz-resultado').hidden=false;$('quiz-resultado').scrollIntoView({behavior:'smooth',block:'center'});}"
  },
  {
    "title": "Compatibilidade",
    "category": "Interface / Resultado",
    "description": "A interface recebe o resultado do teste, aguarda a resposta da outra pessoa e mostra a porcentagem de respostas em comum.",
    "code": "if(!r.pronto){compatStatus('⏳ Aguardando a outra pessoa responder.');return}\n  compatUltimo=r;\n  $('compat-placar').textContent=r.porcentagem+'% de compatibilidade 💞';\n  $('compat-frase').textContent='Vocês combinaram em '+r.iguais+' de 10 respostas! '+(r.porcentagem>=80?'Sintonia incrível! 💖':r.porcentagem>=50?'Vocês têm muito em comum! 💕':'Cada diferença é uma chance de se conhecer melhor! 🌷');\n  $('compat-resultado').hidden=false;compatStatus('🪙 Teste completo: +3 moedas para cada um (+6 no pet), concedidas uma vez por partida.');mascoteRecarregarRecompensa();$('compat-resultado').scrollIntoView({behavior:'smooth',block:'center'});"
  },
  {
    "title": "Tema visual",
    "category": "Interface / Dia e noite",
    "description": "Alterna o estado claro ou escuro, interrompe o efeito anterior e atualiza a animação do cabeçalho.",
    "code": "function trocarAnimacaoDoTema(escuro){\n    temaEscuro=escuro;\n    clearTimeout(temporizadorBeijo);\n    beijoEmReproducao=false;\n    definirAnimacaoCabecalho(animacaoNormalAtual(),true);\n}"
  },
  {
    "title": "Mascote",
    "category": "Sistema / Evolução",
    "description": "O nível do pet determina o estágio de crescimento. O progresso de experiência fica limitado a cem por cento.",
    "code": "export function levelProgress(s) {\n  const current = Number.isFinite(s.xp_atual)\n      ? s.xp_atual\n      : s.experiencia % 100,\n    next = Number(s.xp_proximo) || 100;\n  return { current, next, percent: Math.min(100, (current / next) * 100) };\n}\nexport const petAge = (n) =>\n  n < 5\n    ? \"bebe\"\n    : n < 10\n      ? \"filhote\"\n      : n < 20\n        ? \"juvenil\"\n        : n < 30\n          ? \"jovem\"\n          : \"adulto\";"
  }
];
