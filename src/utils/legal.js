// Textos legais do app. Para mudar algo, edite aqui: a tela Legal só desenha o que está nesta lista.
// Troque CONTATO_EMAIL pelo seu e-mail: a lei (LGPD) pede um canal para as pessoas falarem com você.

export const CONTATO_EMAIL = "kayugakun@gmail.com"
export const ATUALIZADO_EM = "02/12/2026"

const contato = CONTATO_EMAIL
  ? `Escreva para ${CONTATO_EMAIL}.`
  : "Use o canal de contato indicado por quem lhe apresentou o app."

export const TERMOS = [
  {
    titulo: "1. O que é o Controle Financeiro",
    texto: [
      "O Controle Financeiro é um aplicativo para você organizar suas finanças pessoais e, se quiser, as de um pequeno negócio: lançamentos, caixinhas, contas, cartões, dívidas, metas, relatórios e grupos de despesas divididas.",
      "Ao criar uma conta ou usar o app, você concorda com estes termos. Se não concordar, não use o app."
    ]
  },
  {
    titulo: "2. Sua conta",
    texto: [
      "Você é responsável pela senha, pelo PIN e pelo aparelho que usa para entrar. Quem tiver acesso a eles verá seus dados.",
      "O app é pensado para maiores de 18 anos. Menores só devem usar com acompanhamento de um responsável.",
      "O modo convidado funciona sem conta e guarda tudo só no seu aparelho. Se você limpar os dados do navegador, apagar o app ou trocar de aparelho, esses dados se perdem, a menos que tenha criado uma conta ou feito um backup."
    ]
  },
  {
    titulo: "3. Os números são apoio, não aconselhamento",
    texto: [
      "Cálculos, previsões, simulações (rendimento, financiamento, aposentadoria), avisos sobre limite do MEI, resumos de imposto de renda e relatórios são estimativas feitas com os dados que você informou e com regras simplificadas.",
      "Eles não substituem a orientação de um contador, de um consultor financeiro ou de um advogado, e não garantem resultado algum. Confira os valores importantes antes de tomar decisões ou de declarar qualquer coisa à Receita Federal."
    ]
  },
  {
    titulo: "4. O que você pode e não pode fazer",
    texto: [
      "Use o app para fins lícitos e pessoais ou do seu negócio. Não é permitido:"
    ],
    lista: [
      "tentar acessar dados de outras pessoas ou burlar as proteções do app;",
      "sobrecarregar, copiar em massa ou testar a segurança do serviço sem autorização;",
      "usar os grupos para assediar, ofender ou enganar outras pessoas;",
      "inserir conteúdo ilegal."
    ]
  },
  {
    titulo: "5. Grupos de despesas divididas",
    texto: [
      "Quem entra num grupo passa a ver o nome do grupo, o nome de exibição dos membros e todos os lançamentos do grupo, e os outros membros veem os seus. Só entre com o código de pessoas em quem você confia.",
      "O código de convite vale por 7 dias e dá acesso ao grupo a quem o usar: compartilhe só com quem você quer convidar.",
      "Quem criou o grupo pode excluí-lo para todos. Qualquer membro pode sair. Os saldos mostrados são calculados a partir dos lançamentos; acertar o pagamento de fato é combinado entre vocês, fora do app."
    ]
  },
  {
    titulo: "6. Disponibilidade e backups",
    texto: [
      "O app é oferecido como está. Fazemos o possível para mantê-lo no ar e seguro, mas podem acontecer falhas, manutenções e mudanças, inclusive nos serviços de terceiros em que ele se apoia (como o Firebase, do Google).",
      "Guarde seus próprios backups: em Perfil você pode exportar tudo em arquivo e conferir as cópias automáticas na nuvem."
    ]
  },
  {
    titulo: "7. Responsabilidade",
    texto: [
      "Você responde pela exatidão dos dados que lança. Dentro do que a lei permite, o responsável pelo app não se responsabiliza por perdas decorrentes de dados incorretos, de uso indevido da sua conta, de indisponibilidade do serviço ou de decisões tomadas com base nos números exibidos.",
      "Nada aqui limita direitos que a lei garante a você, como os do Código de Defesa do Consumidor, quando aplicáveis."
    ]
  },
  {
    titulo: "8. Encerramento",
    texto: [
      "Você pode parar de usar e excluir sua conta quando quiser, em Perfil > Excluir conta. Podemos suspender contas que violem estes termos ou coloquem outras pessoas em risco."
    ]
  },
  {
    titulo: "9. Mudanças e lei aplicável",
    texto: [
      "Estes termos podem mudar. Quando mudarem de forma importante, avisaremos pelo próprio app, e a data no topo desta página será atualizada.",
      "Valem as leis do Brasil. Em caso de conflito, fica eleito o foro do seu domicílio, quando você for consumidor."
    ]
  },
  {
    titulo: "10. Contato",
    texto: [contato]
  }
]

export const PRIVACIDADE = [
  {
    titulo: "Resumo rápido",
    texto: [
      "Seus dados financeiros são seus. Não vendemos, não alugamos e não usamos seus dados para anúncios. O app não tem publicidade nem ferramentas de rastreamento de comportamento."
    ]
  },
  {
    titulo: "1. Quais dados usamos",
    texto: ["Depende de como você usa o app:"],
    lista: [
      "Conta: nome, e-mail e foto de perfil (do Google ou a que você enviar). A senha, quando você usa e-mail e senha, é tratada pelo Firebase Authentication e não fica visível para nós.",
      "Seus dados financeiros: lançamentos, categorias, etiquetas, caixinhas, contas, cartões, dívidas, orçamentos, metas, cenários do planejador e, no modo negócio, clientes e configurações do MEI.",
      "Segurança: cópias automáticas mensais, histórico de alterações e a lista de aparelhos em que você entrou (nome do aparelho e data do último acesso).",
      "Grupos: nome do grupo, o nome que você usa nele e os lançamentos feitos por você.",
      "No seu aparelho: preferências (tema, menu, modo leve), uma cópia local dos dados para funcionar sem internet e as opções de PIN e bloqueio."
    ]
  },
  {
    titulo: "2. Para que usamos",
    texto: [
      "Só para fazer o app funcionar: mostrar seus números, sincronizar entre seus aparelhos, guardar cópias de segurança, permitir os grupos e proteger sua conta. Não tomamos decisões automatizadas sobre você nem criamos perfis de consumo."
    ]
  },
  {
    titulo: "3. Onde ficam e com quem são compartilhados",
    texto: [
      "Os dados da sua conta ficam no Firebase (Authentication e Firestore), serviço do Google. Os servidores do Google podem estar fora do Brasil, o que caracteriza transferência internacional de dados, feita com base na LGPD.",
      "A hospedagem do site é feita pela Vercel. A fonte de letra (Manrope) é carregada do Google Fonts, e por isso o Google recebe o endereço IP de quem abre o app.",
      "Dentro de um grupo, os outros membros veem o que está descrito nos Termos (seção 5). Fora isso, não compartilhamos seus dados com ninguém, a não ser que uma lei ou ordem judicial exija."
    ]
  },
  {
    titulo: "4. Modo convidado",
    texto: [
      "No modo convidado nada é enviado para a nuvem. Tudo fica só no navegador do seu aparelho, até você criar uma conta e escolher levar os dados."
    ]
  },
  {
    titulo: "5. Por quanto tempo guardamos",
    texto: [
      "Enquanto sua conta existir. Ao excluir a conta em Perfil > Excluir conta, apagamos o seu documento, as cópias de segurança e o seu login, e limpamos os dados guardados no aparelho.",
      "Atenção aos grupos: os lançamentos que você registrou num grupo pertencem ao grupo e continuam visíveis para os outros membros. Se quiser removê-los, apague os lançamentos, saia do grupo ou exclua o grupo (se você o criou) antes de excluir a conta."
    ]
  },
  {
    titulo: "6. Seus direitos (LGPD)",
    texto: ["Você pode, a qualquer momento:"],
    lista: [
      "saber quais dados temos e acessá-los (tudo aparece no app);",
      "corrigir dados (editando no app);",
      "levar seus dados com você (Perfil > Backup exporta um arquivo, e as transações saem em CSV);",
      "apagar seus dados (Perfil > Excluir conta);",
      "pedir informações sobre compartilhamento e retirar consentimentos;",
      "reclamar à Autoridade Nacional de Proteção de Dados (ANPD)."
    ],
    depois: ["Para qualquer pedido que você não consiga fazer sozinho pelo app: " + contato]
  },
  {
    titulo: "7. Segurança",
    texto: [
      "Usamos conexão criptografada (HTTPS) e regras no banco de dados para que cada pessoa acesse só o que é seu, ou do grupo de que participa. Você pode ativar PIN ou biometria para travar o app e ver os aparelhos conectados em Perfil.",
      "Nenhum sistema é 100% seguro. Use uma senha forte e exclusiva, e saia da conta em aparelhos que não são seus."
    ]
  },
  {
    titulo: "8. Crianças e adolescentes",
    texto: [
      "O app não é voltado a menores de 18 anos e não coletamos dados de menores de propósito. Se você acha que um menor criou uma conta sem acompanhamento, fale com a gente para removê-la."
    ]
  },
  {
    titulo: "9. Mudanças nesta política",
    texto: [
      "Se algo importante mudar, avisaremos no app e atualizaremos a data desta página."
    ]
  },
  {
    titulo: "10. Contato",
    texto: [contato]
  }
]
