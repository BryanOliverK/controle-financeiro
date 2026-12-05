import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'

import Header from './components/Header'
import CaixinhasResumo from './components/CaixinhasResumo'
import ParaOndeFoi from './components/ParaOndeFoi'
import Recibo from './components/Recibo'
import Sidebar from './components/Sidebar'
import Resumo from './components/Resumo'
import LancamentoRapido from './components/LancamentoRapido'
import InstalarApp from './components/InstalarApp'
import TelaBoasVindas from './components/TelaBoasVindas'
import MetaCartao from './components/MetaCartao'
import StatusNuvem from './components/StatusNuvem'
import TelaBloqueio from './components/TelaBloqueio'
import { useBloqueio } from './hooks/useBloqueio'
import { useOnline } from './hooks/useOnline'
import { estadoNuvem } from './utils/nuvem'
import Transacao from './components/Transacao'
import FormularioTransacao from './components/FormularioTransacao'
import Previsao from './components/Previsao'
import LimparHistorico from './components/LimparHistorico'
import BoasVindas from './components/BoasVindas'
import Icone from './components/Icone'
import Vazio from './components/Vazio'
import Login from './components/Login'
import Legal from './components/Legal'
import TelaCarregando from './components/TelaCarregando'
import TelaIntro from './components/TelaIntro'

import { NOVIDADES } from './novidades'
import LimiteDeErro from './components/LimiteDeErro'
import CarregandoAba from './components/CarregandoAba'

import { useAviso } from './hooks/useAviso'
import { useAtalhos } from './hooks/useAtalhos'
import { useAtualizacao } from './hooks/useAtualizacao'
import { useInstalar } from './hooks/useInstalar'
import { useLocalStorage } from './hooks/useLocalStorage'
import { useLogin } from './hooks/useLogin'
import { useSincronizacao } from './hooks/useSincronizacao'

import {
  categoriaCompativel,
  nomeCategoria,
  novaChaveCategoria,
  definirPerfilCategorias,
  registrarCategorias,
  todasCategorias
} from './utils/categorias'
import {
  NEGOCIO_PADRAO,
  avisosDoNegocio,
  clientesUsados,
  limparCliente,
  limparNegocio,
  limparPerfil,
  perfilDe
} from './utils/negocio'
import { semCartao, semOculta } from './utils/historico'
import { chaveFatura, infoCartao, limparFaturasPagas, registrarCartoes } from './utils/cartoes'
import { listarCompromissos } from './utils/compromissos'
import { fotoDeArquivo } from './utils/foto'
import { iniciais, primeiroNome, saudacao } from './utils/perfil'
import { ESTILO_MENU_PADRAO, limparEstiloMenu } from './utils/menu'
import { preferePoucoMovimento } from './utils/animacao'
import { infoConta, limparContas, limparTransferencias, registrarContas, semConta, validarTransferencia } from './utils/contas'
import { comPagamento, limparDividas, semPagamento, transacaoDoPagamento, validarPagamento } from './utils/dividas'
import { MAX_PARCELAS, gerarParcelas } from './utils/parcelas'
import { desfazerCompra as reverterCompraDesejo, limparDesejos, marcarComprado } from './utils/desejos'
import { gerarAvisos, limparAvisosLidos } from './utils/avisos'
import { calcularPrevisao } from './utils/previsao'
import { contarEtiquetas, limparEtiquetas } from './utils/etiquetas'
import { limparIr } from './utils/ir'
import { limparCenarios } from './utils/planejador'
import {
  agruparPorData,
  calcularResumo,
  filtrar,
  gastosPorCategoria,
  listarMeses,
  ordenar,
  saldoDoDia
} from './utils/calculos'
import { baixarBackup, lerBackup } from './utils/backup'
import { adicionarEntradas, descrever as descreverAtividade, diferencas, limparHistorico, podeReverter, reverter } from './utils/atividade'
import { useBackupNuvem } from './hooks/useBackupNuvem'
import { idDoAparelho, useAparelhos } from './hooks/useAparelhos'
import { limparAparelhos, pedirSaida, pedirSaidaDosOutros, removerAparelho } from './utils/aparelhos'
import Aparelhos from './components/Aparelhos'
import CopiasNuvem from './components/CopiasNuvem'
import { baixarCSV } from './utils/exportar'
import {
  arredondar,
  brl,
  chaveMes,
  contar,
  dataParaIso,
  nomeMes,
  novoId,
  paraInputData
} from './utils/formatar'
import { unirPorId } from './utils/listas'
import { gastoDaCategoria, mensagemAlerta } from './utils/orcamentos'
import { gastoDoMes, limparMeta, mensagemAlertaMeta } from './utils/metaGeral'
import { criarRecorrente, gerarPendentes } from './utils/recorrentes'
import { imprimirRelatorio, montarRelatorioHtml } from './utils/relatorio'
import { validarTransacao } from './utils/validacao'

import './App.css'
import './categorias.css'
import './menu-mobile.css'
import './menu.css'
import './fx.css'
import './extras.css'
import './caixinhas.css'
import './login.css'
import './carregando.css'
import './intro.css'
import './recursos.css'
import './desejos.css'
import './fx2.css'
import './cedula.css'
import './cedula2.css'
import './entrada.css'
import './login-cedula.css'
import './tutorial.css'
import ConviteTutorial from './components/ConviteTutorial'
import { deveConvidar, escolhaValida } from './utils/tutorial'

// data vazia = hoje (o formulário mostra a data de hoje e resolve ao salvar)

// Telas carregadas só quando precisam (abrir o app fica mais rápido).
// Depois que o app abre, tudo é baixado em segundo plano para funcionar offline.
const CARREGAR = {
  Desejos: () => import('./components/Desejos'),
  Avisos: () => import('./components/Avisos'),
  Cartoes: () => import('./components/Cartoes'),
  Contas: () => import('./components/Contas'),
  Perfil: () => import('./components/Perfil'),
  Dividas: () => import('./components/Dividas'),
  Compromissos: () => import('./components/Compromissos'),
  GerenciarCategorias: () => import('./components/GerenciarCategorias'),
  ImportarExtrato: () => import('./components/ImportarExtrato'),
  Caixinhas: () => import('./components/Caixinhas'),
  AjudaAtalhos: () => import('./components/AjudaAtalhos'),
  Tutorial: () => import('./components/Tutorial'),
  Orcamentos: () => import('./components/Orcamentos'),
  MetaGeral: () => import('./components/MetaGeral'),
  ResumoAnual: () => import('./components/ResumoAnual'),
  Recorrentes: () => import('./components/Recorrentes'),
  Relatorios: () => import('./components/Relatorios'),
  Planejador: () => import('./components/Planejador'),
  Negocio: () => import('./components/Negocio'),
  Grupos: () => import('./components/Grupos')
}

const Avisos = lazy(CARREGAR.Avisos)
const Desejos = lazy(CARREGAR.Desejos)
const Cartoes = lazy(CARREGAR.Cartoes)
const Contas = lazy(CARREGAR.Contas)
const Perfil = lazy(CARREGAR.Perfil)
const Dividas = lazy(CARREGAR.Dividas)
const Compromissos = lazy(CARREGAR.Compromissos)
const GerenciarCategorias = lazy(CARREGAR.GerenciarCategorias)
const ImportarExtrato = lazy(CARREGAR.ImportarExtrato)
const Caixinhas = lazy(CARREGAR.Caixinhas)
const AjudaAtalhos = lazy(CARREGAR.AjudaAtalhos)
const Tutorial = lazy(CARREGAR.Tutorial)
const Orcamentos = lazy(CARREGAR.Orcamentos)
const MetaGeral = lazy(CARREGAR.MetaGeral)
const ResumoAnual = lazy(CARREGAR.ResumoAnual)
const Recorrentes = lazy(CARREGAR.Recorrentes)
const Relatorios = lazy(CARREGAR.Relatorios)
const Planejador = lazy(CARREGAR.Planejador)
const Negocio = lazy(CARREGAR.Negocio)
const Grupos = lazy(CARREGAR.Grupos)

const FORM_VAZIO = {
  descricao: "", valor: "", tipo: "", categoria: "", data: "",
  repetir: false, parcelar: false, parcelas: "2", cartaoId: "", contaId: "", etiquetas: [], ir: "", cliente: ""
}

const ABAS = [
  { id: "inicio", icone: "inicio", nome: "Início", grupo: "principal" },
  { id: "transacoes", icone: "trocar", nome: "Transações", grupo: "principal" },
  { id: "graficos", icone: "graficos", nome: "Gráficos", grupo: "principal" },
  { id: "caixinhas", icone: "caixinha", nome: "Caixinhas", grupo: "dinheiro", so: "pessoal" },
  { id: "contas", icone: "carteira", nome: "Contas", grupo: "dinheiro", so: "pessoal" },
  { id: "planejar", icone: "calendario", nome: "Planejar", grupo: "dinheiro", so: "pessoal" },
  { id: "relatorios", icone: "documento", nome: "Relatórios", grupo: "dinheiro" },
  { id: "futuro", icone: "alvo", nome: "Meu futuro", grupo: "dinheiro", so: "pessoal" },
  { id: "grupos", icone: "grupo", nome: "Grupos", grupo: "dinheiro", so: "pessoal", conta: true },
  { id: "desejos", icone: "carrinho", nome: "Desejos", grupo: "dinheiro" },
  { id: "negocio", icone: "trabalho", nome: "Meu negócio", grupo: "dinheiro", so: "negocio" },
  { id: "avisos", icone: "sino", nome: "Avisos", grupo: "acoes" },
  { id: "nova", icone: "adicionar", nome: "Adicionar", grupo: "acoes", destaque: true },
  { id: "perfil", icone: "perfil", nome: "Perfil", grupo: "conta", rodape: true }
]

function AppPrincipal() {

  // Estados da tela

  const [aba, setAba] = useState(() => {
    // Atalho do ícone instalado (pressionar e segurar): ./?atalho=nova
    try {
      return new URLSearchParams(window.location.search).get("atalho") === "nova" ? "nova" : "inicio"
    } catch {
      return "inicio"
    }
  })
  const [iniciarPrivado, setIniciarPrivado] = useLocalStorage("iniciarPrivado", true)
  const [privado, setPrivado] = useState(iniciarPrivado)
  const [modoLeve, setModoLeve] = useLocalStorage("modoLeve", preferePoucoMovimento())
  const [estiloMenuSalvo, setEstiloMenu] = useLocalStorage("menuCelular", ESTILO_MENU_PADRAO)
  const estiloMenu = limparEstiloMenu(estiloMenuSalvo)
  const [mes, setMes] = useState("todos")

  const [busca, setBusca] = useState("")
  const [filtroTipo, setFiltroTipo] = useState("todos")
  const [filtroEtiqueta, setFiltroEtiqueta] = useState("")
  const [ordenacao, setOrdenacao] = useState("recentes")

  const [form, setForm] = useState(FORM_VAZIO)
  const [editandoId, setEditandoId] = useState(null)
  const [limparAberto, setLimparAberto] = useState(false)
  const [importarAberto, setImportarAberto] = useState(false)
  const [ajudaAberta, setAjudaAberta] = useState(false)
  const [tutorialAberto, setTutorialAberto] = useState(false)
  const [tutorialEscolha, setTutorialEscolha] = useLocalStorage("tutorialEscolha", "", { texto: true })
  const [conviteAtrasado, setConviteAtrasado] = useState(false)

  // Dados (guardados no aparelho; a sincronização com a nuvem vem mais abaixo)

  const [transacoes, setTransacoes] = useLocalStorage("transacoes", [])
  const [caixinhas, setCaixinhas] = useLocalStorage("caixinhas", [])
  const [cdi, setCdi] = useLocalStorage("cdi", "14.5", { texto: true })
  const [pctCdi, setPctCdi] = useLocalStorage("pctCdi", "100", { texto: true })
  const [orcamentos, setOrcamentos] = useLocalStorage("orcamentos", {})
  const [metaGasto, setMetaGasto] = useLocalStorage("metaGasto", 0)
  const [recorrentes, setRecorrentes] = useLocalStorage("recorrentes", [])
  const [categoriasExtras, setCategoriasExtras] = useLocalStorage("categoriasExtras", [])
  const [cartoes, setCartoes] = useLocalStorage("cartoes", [])
  const [faturasPagas, setFaturasPagas] = useLocalStorage("faturasPagas", [])
  const [avisosLidos, setAvisosLidos] = useLocalStorage("avisosLidos", [])
  const [dividas, setDividas] = useLocalStorage("dividas", [])
  const [contas, setContas] = useLocalStorage("contas", [])
  const [transferencias, setTransferencias] = useLocalStorage("transferencias", [])
  const [foto, setFoto] = useLocalStorage("foto", "", { texto: true })
  const [historico, setHistorico] = useLocalStorage("historico", [])
  const [aparelhos, setAparelhos] = useLocalStorage("aparelhos", [])
  const [cenarios, setCenarios] = useLocalStorage("cenarios", [])
  const [ultimoBackup, setUltimoBackup] = useLocalStorage("ultimoBackup", 0)
  const [perfilSalvo, setPerfilAtivo] = useLocalStorage("perfilAtivo", "pessoal")
  const [negocioSalvo, setNegocio] = useLocalStorage("negocio", NEGOCIO_PADRAO)
  const [desejosSalvos, setDesejos] = useLocalStorage("desejos", [])
  const desejos = useMemo(() => limparDesejos(desejosSalvos), [desejosSalvos])
  const perfil = limparPerfil(perfilSalvo)
  const negocio = useMemo(() => limparNegocio(negocioSalvo), [negocioSalvo])
  const [modoEscuro, setModoEscuro] = useLocalStorage("modoEscuro", false)
  const [boasVindasVistas, setBoasVindasVistas] = useLocalStorage("boasVindasVistas", false)

  // As categorias do usuário precisam estar registradas antes de a tela desenhar
  registrarCategorias(categoriasExtras)
  definirPerfilCategorias(perfil)
  registrarCartoes(cartoes)
  registrarContas(contas)

  const { aviso, mostrarAviso, fecharAviso } = useAviso()
  const { podeInstalar, instalar } = useInstalar()
  const { atualizacaoDisponivel, atualizar } = useAtualizacao()

  // Login e sincronização com a nuvem (veja hooks/useLogin e hooks/useSincronizacao)

  const {
    usuario, convidado, levandoDados, entrarComoConvidado, criarContaDoConvidado, voltarAoConvidado, apagarConvidado,
    verificandoLogin, erroLogin,
    entrarComGoogle, entrarComEmail, criarContaComEmail, recuperarSenha, sair,
    salvarNome, enviarRedefinicaoDeSenha, excluirConta: excluirContaDeLogin
  } = useLogin()

  // Bloqueio por PIN e saída por inatividade
  const bloqueio = useBloqueio({ usuario, onSair: sair })

  // Enquanto a conta é excluída, a sincronização fica parada (senão recriaria os dados)
  const [excluindoConta, setExcluindoConta] = useState(false)

  const online = useOnline()

  const { remotoAplicado, sincronizado, erroSincronia, enviando, erroEnvio, erroEscuta, tentarDeNovo } = useSincronizacao({
    usuario,
    mostrarAviso,
    pausado: excluindoConta,
    dados: { transacoes, caixinhas, cdi, pctCdi, orcamentos, recorrentes, categoriasExtras, cartoes, faturasPagas, avisosLidos, dividas, contas, transferencias, foto, metaGasto, historico, aparelhos, cenarios, negocio, desejos },
    alterar: { setTransacoes, setCaixinhas, setCdi, setPctCdi, setOrcamentos, setRecorrentes, setCategoriasExtras, setCartoes, setFaturasPagas, setAvisosLidos, setDividas, setContas, setTransferencias, setFoto, setMetaGasto, setHistorico, setAparelhos, setCenarios, setNegocio, setDesejos }
  })

  // Aparelhos conectados (e saída remota)
  useAparelhos({ usuario: convidado ? null : usuario, sincronizado, pausado: excluindoConta, aparelhos, setAparelhos, onSair: sair })

  // Histórico de alterações: compara a lista de antes com a de agora.
  // Mudanças que vieram da nuvem (outro aparelho) não entram: já foram
  // registradas lá, por quem fez.
  const transacoesAnteriores = useRef(null)

  useEffect(() => {
    if (!sincronizado) {
      transacoesAnteriores.current = null
      return
    }

    if (transacoesAnteriores.current === null) {
      transacoesAnteriores.current = transacoes
      remotoAplicado.current = false
      return
    }

    if (transacoesAnteriores.current === transacoes) {
      return
    }

    const antes = transacoesAnteriores.current
    transacoesAnteriores.current = transacoes

    if (remotoAplicado.current) {
      remotoAplicado.current = false
      return
    }

    const novas = diferencas(antes, transacoes, Date.now(), novoId)

    if (novas.length > 0) {
      setHistorico((atual) => adicionarEntradas(limparHistorico(atual), novas, Date.now()))
    }
  }, [transacoes, sincronizado])

  // Cópias automáticas na nuvem (uma por mês)
  const copiasNuvem = useBackupNuvem({
    usuario: convidado ? null : usuario,
    sincronizado,
    pausado: excluindoConta,
    dados: { transacoes, caixinhas, cdi, pctCdi, orcamentos, recorrentes, categoriasExtras, cartoes, faturasPagas, dividas, contas, transferencias, metaGasto }
  })


  // Lançamentos mensais: lança os meses que já chegaram (só depois de sincronizar)

  useEffect(() => {
    if (!usuario || !sincronizado) {
      return
    }

    const pendentes = gerarPendentes(recorrentes)

    if (!pendentes) {
      return
    }

    setRecorrentes(pendentes.recorrentes)

    setTransacoes((atuais) => {
      const ids = new Set(atuais.map((t) => t.id))
      const novas = pendentes.transacoes.filter((t) => !ids.has(t.id))

      return novas.length > 0 ? [...atuais, ...novas] : atuais
    })

    mostrarAviso(
      "Lançado automaticamente: " +
      contar(pendentes.transacoes.length, "transação mensal", "transações mensais")
    )
  }, [usuario, sincronizado, recorrentes, setRecorrentes, setTransacoes, mostrarAviso])

  // Valores calculados

  // Transações ocultas (limpar histórico) ficam guardadas, mas fora de listas e totais
  // O perfil aberto (Pessoal ou Meu negócio) decide o que aparece em listas, totais e gráficos
  const pessoais = useMemo(() => transacoes.filter((t) => !t.oculta && perfilDe(t) === "pessoal"), [transacoes])
  const visiveis = useMemo(
    () => perfil === "negocio" ? transacoes.filter((t) => !t.oculta && perfilDe(t) === "negocio") : pessoais,
    [transacoes, perfil, pessoais]
  )
  const recorrentesDoPerfil = useMemo(() => recorrentes.filter((r) => perfilDe(r) === perfil), [recorrentes, perfil])
  const recorrentesPessoais = useMemo(() => recorrentes.filter((r) => perfilDe(r) === "pessoal"), [recorrentes])
  const clientes = useMemo(() => clientesUsados(transacoes), [transacoes])
  const avisosNegocio = useMemo(() => avisosDoNegocio(transacoes, negocio), [transacoes, negocio])

  const mesesDisponiveis = useMemo(() => listarMeses(visiveis), [visiveis])

  // Previsão do mês e compromissos futuros
  const previsao = useMemo(
    () => calcularPrevisao(visiveis, recorrentesDoPerfil),
    [visiveis, recorrentesDoPerfil]
  )

  // Números que a tela Desejos usa para simular "e se eu comprar?"
  const contextoDesejos = useMemo(() => {
    const mes = chaveMes(new Date())

    return {
      saldoHoje: previsao.saldoHoje,
      saldoPrevisto: previsao.saldoPrevisto,
      gastoMes: gastoDoMes(visiveis, mes),
      metaGasto: perfil === "pessoal" ? metaGasto : 0,
      orcamentos: perfil === "pessoal" ? orcamentos : {},
      gastoCategoria: (categoria) => gastoDaCategoria(visiveis, categoria, mes)
    }
  }, [previsao, visiveis, perfil, metaGasto, orcamentos])


  const compromissos = useMemo(
    () => listarCompromissos({ transacoes: visiveis, recorrentes: recorrentesDoPerfil, cartoes: perfil === "negocio" ? [] : cartoes, faturasPagas }),
    [visiveis, recorrentesDoPerfil, cartoes, faturasPagas, perfil]
  )

  const previsaoPessoal = useMemo(
    () => calcularPrevisao(pessoais, recorrentesPessoais),
    [pessoais, recorrentesPessoais]
  )

  // Avisos (vencimentos, lembretes, orçamento, novidades) e quantos faltam ler
  const avisos = useMemo(
    () => gerarAvisos({ transacoes: pessoais, recorrentes: recorrentesPessoais, cartoes, faturasPagas, orcamentos, previsao: previsaoPessoal, dividas, metaGasto, ultimoBackup: ultimoBackup > 0 ? ultimoBackup : NaN, extras: avisosNegocio }),
    [pessoais, recorrentesPessoais, cartoes, faturasPagas, orcamentos, previsaoPessoal, dividas, metaGasto, ultimoBackup, avisosNegocio]
  )

  const lidosSet = useMemo(() => new Set(avisosLidos), [avisosLidos])

  const naoLidos = avisos.filter((a) => !lidosSet.has(a.id)).length + (atualizacaoDisponivel ? 1 : 0)

  const abasComSelo = ABAS.filter((a) => (!a.so || a.so === perfil) && !(a.conta && convidado)).map((a) => {
    if (a.id === "avisos") return { ...a, selo: naoLidos }
    if (a.id === "perfil") return { ...a, avatar: { foto: foto || usuario?.photoURL || "", iniciais: iniciais(usuario?.displayName, usuario?.email) } }
    return a
  })

  const mesAtivo =
    mes === "todos" || mesesDisponiveis.includes(mes) ? mes : "todos"

  const transacoesDoMes = useMemo(
    () => mesAtivo === "todos"
      ? visiveis
      : visiveis.filter((t) => chaveMes(t.data) === mesAtivo),
    [visiveis, mesAtivo]
  )

  // O orçamento é mensal: usa o mês escolhido no filtro ou, em "todos", o mês atual
  const mesOrcamento = mesAtivo === "todos" ? chaveMes(new Date()) : mesAtivo

  const { saldo, entradas, saidas } = useMemo(
    () => calcularResumo(transacoesDoMes),
    [transacoesDoMes]
  )

  const { gastos, totalGastos } = useMemo(
    () => gastosPorCategoria(transacoesDoMes),
    [transacoesDoMes]
  )

  // Etiquetas em uso (todas as transações) e o filtro, que some sozinho se a etiqueta deixar de existir
  const etiquetasUsadas = useMemo(() => contarEtiquetas(visiveis), [visiveis])

  const etiquetaFiltrada = etiquetasUsadas.some((e) => e.nome === filtroEtiqueta) ? filtroEtiqueta : ""

  const transacoesOrdenadas = useMemo(
    () => ordenar(filtrar(transacoesDoMes, { busca, filtroTipo, filtroEtiqueta: etiquetaFiltrada }), ordenacao),
    [transacoesDoMes, busca, filtroTipo, etiquetaFiltrada, ordenacao]
  )

  // Totais do que está na lista quando há uma etiqueta escolhida
  const resumoDaEtiqueta = useMemo(
    () => (etiquetaFiltrada ? calcularResumo(transacoesOrdenadas) : null),
    [etiquetaFiltrada, transacoesOrdenadas]
  )

  const transacoesPorData = useMemo(
    () => agruparPorData(transacoesOrdenadas),
    [transacoesOrdenadas]
  )

  const ultimasTransacoes = useMemo(
    () => ordenar(transacoesDoMes, "recentes").slice(0, 6),
    [transacoesDoMes]
  )

  // Navegação

  // Troca de perfil: volta ao início se a tela aberta não existe no outro perfil
  function trocarPerfil(novo) {
    const p = limparPerfil(novo)

    if (p === perfil) {
      return
    }

    setPerfilAtivo(p)
    setEditandoId(null)
    setForm(FORM_VAZIO)
    setMes("todos")
    setBusca("")
    setFiltroTipo("todos")
    setFiltroEtiqueta("")

    const atual = ABAS.find((a) => a.id === aba)

    if (atual?.so && atual.so !== p) {
      setAba("inicio")
    }
  }

  // Avisos do negócio abrem direto no perfil certo
  function abrirDoAviso(destino) {
    if (destino === "negocio") {
      setPerfilAtivo("negocio")
    }

    mudarAba(destino)
  }

  function mudarAba(id) {
    // Saiu da tela de adicionar no meio de uma edição: cancela a edição
    if (id !== "nova" && editandoId) {
      setEditandoId(null)
      setForm(FORM_VAZIO)
    }

    setAba(id)
  }

  // Transações

  function alterarCampo(campo, valor) {
    setForm((atual) => {
      const novo = { ...atual, [campo]: valor }

      // Entrada não é paga com cartão
      if (campo === "tipo" && valor === "entrada") {
        novo.cartaoId = ""
        novo.parcelar = false
      }

      // Trocou o tipo e a categoria escolhida não combina mais: limpa
      if (
        campo === "tipo" &&
        novo.categoria !== "" &&
        !categoriaCompativel(novo.categoria, valor)
      ) {
        novo.categoria = ""
      }

      return novo
    })
  }

  function salvarTransacao() {

    const erro = validarTransacao(form)

    if (erro) {
      mostrarAviso(erro, "erro")
      return
    }

    const valorNumerico = arredondar(Number(form.valor))

    const parcelando = !editandoId && form.parcelar && form.tipo === "saida"
    const quantidade = Math.floor(Number(form.parcelas))

    if (parcelando && !(quantidade >= 2 && quantidade <= MAX_PARCELAS)) {
      mostrarAviso(`Informe de 2 a ${MAX_PARCELAS} parcelas`, "erro")
      return
    }

    if (editandoId) {

      setTransacoes((atuais) => atuais.map((t) => {
        if (t.id !== editandoId) {
          return t
        }

        const atualizada = {
          ...t,
          descricao: form.descricao.trim(),
          valor: valorNumerico,
          tipo: form.tipo,
          categoria: form.categoria,
          data: dataParaIso(form.data, t.data)
        }

        if (form.tipo === "saida" && form.cartaoId) {
          atualizada.cartaoId = form.cartaoId
        } else {
          delete atualizada.cartaoId
        }

        if (form.contaId) {
          atualizada.contaId = form.contaId
        } else {
          delete atualizada.contaId
        }

        const etiquetas = limparEtiquetas(form.etiquetas)

        if (etiquetas.length > 0) {
          atualizada.etiquetas = etiquetas
        } else {
          delete atualizada.etiquetas
        }

        if (form.tipo === "saida" && limparIr(form.ir)) {
          atualizada.ir = form.ir
        } else {
          delete atualizada.ir
        }

        if (perfilDe(t) === "negocio" && form.tipo === "entrada" && limparCliente(form.cliente)) {
          atualizada.cliente = limparCliente(form.cliente)
        } else {
          delete atualizada.cliente
        }

        return atualizada
      }))

      setEditandoId(null)
      mostrarAviso("Transação atualizada")

    } else {

      const base = {
        id: novoId(),
        descricao: form.descricao.trim(),
        valor: valorNumerico,
        tipo: form.tipo,
        categoria: form.categoria,
        ...(form.tipo === "saida" && form.cartaoId ? { cartaoId: form.cartaoId } : {}),
        ...(form.contaId ? { contaId: form.contaId } : {}),
        ...(limparEtiquetas(form.etiquetas).length > 0 ? { etiquetas: limparEtiquetas(form.etiquetas) } : {}),
        ...(form.tipo === "saida" && limparIr(form.ir) && perfil === "pessoal" ? { ir: form.ir } : {}),
        ...(perfil === "negocio" ? { perfil: "negocio" } : {}),
        ...(perfil === "negocio" && form.tipo === "entrada" && limparCliente(form.cliente) ? { cliente: limparCliente(form.cliente) } : {}),
        data: dataParaIso(form.data)
      }

      // Compra parcelada vira uma transação por mês; a primeira é a "nova"
      const lancamentos = parcelando
        ? gerarParcelas({ ...base, valorTotal: valorNumerico }, base.data, quantidade)
        : [base]

      const nova = lancamentos[0]

      setTransacoes((atuais) => [...atuais, ...lancamentos])

      // "Repetir todo mês": a próxima já cai no mês seguinte
      if (form.repetir) {
        setRecorrentes((atuais) => [...atuais, criarRecorrente(nova, nova.data)])
      }

      // Saída que chegou perto (ou passou) do orçamento da categoria ou da meta geral
      const alerta = alertasDoLancamento(nova)

      const mensagem = parcelando
        ? `Compra parcelada em ${quantidade}x adicionada`
        : form.repetir ? "Transação adicionada e repetida todo mês" : "Transação adicionada"

      mostrarAviso(
        alerta ? `${mensagem}. ${alerta}` : mensagem,
        alerta && alerta.includes("estourad") ? "erro" : "info"
      )
    }

    setForm(FORM_VAZIO)
  }

  function definirMetaGasto(valor) {
    const meta = limparMeta(valor)

    setMetaGasto(meta)
    mostrarAviso(meta > 0 ? "Meta de gastos salva" : "Meta de gastos removida")
  }

  // Texto de aviso quando uma saída nova chega perto (ou passa) do orçamento
  // da categoria ou da meta geral do mês. null se não há o que avisar.
  function alertasDoLancamento(nova) {
    if (nova.tipo !== "saida") {
      return null
    }

    const mes = chaveMes(nova.data)
    const avisos = []
    const limite = orcamentos[nova.categoria]

    if (limite) {
      const antes = gastoDaCategoria(visiveis, nova.categoria, mes)
      avisos.push(mensagemAlerta(nova.categoria, antes, arredondar(antes + nova.valor), limite))
    }

    if (metaGasto > 0 && nova.categoria !== "caixinha") {
      const antes = gastoDoMes(visiveis, mes)
      avisos.push(mensagemAlertaMeta(antes, arredondar(antes + nova.valor), metaGasto))
    }

    return avisos.filter(Boolean).join(". ") || null
  }

  // Lançamento rápido ("mercado 85"): já nasce pronto, com Desfazer
  function lancarRapido({ descricao, valor, tipo, categoria, contaId, etiquetas = [], data }) {

    const nova = {
      id: novoId(),
      descricao,
      valor: arredondar(valor),
      tipo,
      categoria,
      ...(contaId && contas.some((c) => c.id === contaId) ? { contaId } : {}),
      ...(limparEtiquetas(etiquetas).length > 0 ? { etiquetas: limparEtiquetas(etiquetas) } : {}),
      ...(perfil === "negocio" ? { perfil: "negocio" } : {}),
      data: data || new Date().toISOString()
    }

    const alerta = alertasDoLancamento(nova)

    setTransacoes((atuais) => [...atuais, nova])

    const texto = `${tipo === "entrada" ? "Entrada" : "Saída"} de ${brl(nova.valor)}: ${descricao}`

    mostrarAviso(
      alerta ? `${texto}. ${alerta}` : texto,
      alerta && alerta.includes("estourad") ? "erro" : "info",
      () => {
        setTransacoes((atuais) => atuais.filter((t) => t.id !== nova.id))
        fecharAviso()
      }
    )
  }

  function iniciarEdicao(id) {

    const transacao = transacoes.find((t) => t.id === id)

    if (!transacao) {
      return
    }

    setForm({
      descricao: transacao.descricao,
      valor: String(transacao.valor),
      tipo: transacao.tipo,
      // Transação antiga com categoria que não combina com o tipo: pede de novo
      categoria: categoriaCompativel(transacao.categoria, transacao.tipo)
        ? transacao.categoria
        : "",
      data: paraInputData(transacao.data),
      repetir: false,
      parcelar: false,
      parcelas: "2",
      cartaoId: transacao.cartaoId && infoCartao(transacao.cartaoId) ? transacao.cartaoId : "",
      contaId: transacao.contaId && infoConta(transacao.contaId) ? transacao.contaId : "",
      etiquetas: limparEtiquetas(transacao.etiquetas),
      ir: limparIr(transacao.ir),
      cliente: limparCliente(transacao.cliente)
    })

    setEditandoId(id)
    setAba("nova")
  }

  function cancelarEdicao() {
    setEditandoId(null)
    setForm(FORM_VAZIO)
  }

  function excluirTransacao(id) {

    const indice = transacoes.findIndex((t) => t.id === id)

    if (indice === -1) {
      return
    }

    const removida = transacoes[indice]

    setTransacoes((atuais) => atuais.filter((t) => t.id !== id))

    mostrarAviso("Transação excluída", "info", () => {
      setTransacoes((atuais) => {
        if (atuais.some((t) => t.id === removida.id)) {
          return atuais
        }

        const copia = [...atuais]
        copia.splice(Math.min(indice, copia.length), 0, removida)
        return copia
      })

      fecharAviso()
    })
  }

  function exportarCSV() {
    baixarCSV(transacoesOrdenadas, `transacoes-${mesAtivo}.csv`)
    mostrarAviso("Arquivo exportado")
  }

  function exportarPDF() {

    if (transacoesDoMes.length === 0) {
      mostrarAviso("Não há transações para o relatório", "erro")
      return
    }

    const html = montarRelatorioHtml({
      titulo: mesAtivo === "todos" ? "Todos os meses" : nomeMes(mesAtivo),
      geradoEm: new Date().toLocaleString("pt-BR"),
      resumo: { saldo, entradas, saidas },
      categorias: Object.entries(gastos)
        .sort((a, b) => b[1] - a[1])
        .map(([chave, valor]) => ({
          nome: chave === "sem-categoria" ? "Sem categoria" : nomeCategoria(chave),
          valor,
          porcentagem: totalGastos > 0 ? (valor / totalGastos) * 100 : 0
        })),
      transacoes: ordenar(transacoesDoMes, "antigas").map((t) => ({
        data: t.data,
        descricao: t.descricao,
        categoriaNome: t.categoria ? nomeCategoria(t.categoria) : "",
        tipo: t.tipo,
        valor: t.valor
      }))
    })

    imprimirRelatorio(html)
    mostrarAviso('Na janela que abrir, escolha "Salvar como PDF"')
  }

  // Orçamentos e lançamentos mensais

  function definirOrcamento(categoria, valor) {
    setOrcamentos((atuais) => {
      const novo = { ...atuais }

      if (valor === null) {
        delete novo[categoria]
      } else {
        novo[categoria] = arredondar(valor)
      }

      return novo
    })

    mostrarAviso(valor === null ? "Limite removido" : "Limite salvo")
  }

  function excluirRecorrente(id) {

    const indice = recorrentes.findIndex((r) => r.id === id)

    if (indice === -1) {
      return
    }

    const removida = recorrentes[indice]

    setRecorrentes((atuais) => atuais.filter((r) => r.id !== id))

    // As transações já lançadas ficam; só deixa de lançar as próximas
    mostrarAviso("Lançamento mensal removido", "info", () => {
      setRecorrentes((atuais) => {
        if (atuais.some((r) => r.id === removida.id)) {
          return atuais
        }

        const copia = [...atuais]
        copia.splice(Math.min(indice, copia.length), 0, removida)
        return copia
      })
    })
  }

  // Limpar histórico: ocultar, restaurar e excluir transações escolhidas (por id)

  function ocultarTransacoes(listaIds) {

    const ids = new Set(listaIds)

    if (ids.size === 0) {
      return
    }

    setTransacoes((atuais) => atuais.map((t) => (ids.has(t.id) ? { ...t, oculta: true } : t)))

    mostrarAviso(contar(ids.size, "transação ocultada", "transações ocultadas"), "info", () => {
      setTransacoes((atuais) => atuais.map((t) => {
        if (!ids.has(t.id)) {
          return t
        }

        return semOculta(t)
      }))

      fecharAviso()
    })
  }

  function restaurarTransacoes(listaIds) {

    const ids = new Set(listaIds)

    if (ids.size === 0) {
      return
    }

    setTransacoes((atuais) => atuais.map((t) => {
      if (!ids.has(t.id)) {
        return t
      }

      return semOculta(t)
    }))

    mostrarAviso(contar(ids.size, "transação restaurada", "transações restauradas"))
  }

  function excluirTransacoesDeVez(listaIds) {

    // Só apaga de vez o que já está oculto
    const ids = new Set(listaIds)
    const removidas = transacoes.filter((t) => ids.has(t.id) && t.oculta)

    if (removidas.length === 0) {
      return
    }

    const idsRemovidas = new Set(removidas.map((t) => t.id))

    setTransacoes((atuais) => atuais.filter((t) => !idsRemovidas.has(t.id)))

    mostrarAviso(contar(removidas.length, "transação excluída", "transações excluídas"), "info", () => {
      setTransacoes((atuais) => unirPorId(atuais, removidas))
      fecharAviso()
    })
  }

  // Avisos

  function marcarAvisosLidos(ids) {
    setAvisosLidos((atuais) => limparAvisosLidos([...atuais, ...ids]))
  }

  // Foto de perfil

  async function trocarFoto(arquivo) {
    try {
      setFoto(await fotoDeArquivo(arquivo))
      mostrarAviso("Foto atualizada")
    } catch (erro) {
      mostrarAviso(erro instanceof Error ? erro.message : "Não foi possível usar essa imagem", "erro")
    }
  }

  function removerFoto() {
    setFoto("")
    mostrarAviso("Foto removida")
  }

  // Excluir a conta (pede senha/Google; veja useLogin)

  async function excluirMinhaConta(senha) {

    setExcluindoConta(true)

    // Dá um instante para a sincronização parar de verdade antes de apagar
    await new Promise((resolver) => setTimeout(resolver, 120))

    const resultado = await excluirContaDeLogin(senha)

    // Só volta a sincronizar se a nuvem ainda tem os dados
    if (!resultado.nuvemApagada) {
      setExcluindoConta(false)
    }

    return resultado.erro
  }

  // Importar extrato

  function importarExtrato(itens, contaId) {

    if (itens.length === 0) {
      return
    }

    const idConta = contaId && contas.some((c) => c.id === contaId) ? contaId : ""

    const novas = itens.map((i) => ({
      id: novoId(),
      descricao: i.descricao,
      valor: arredondar(i.valor),
      tipo: i.tipo,
      categoria: categoriaCompativel(i.categoria, i.tipo) ? i.categoria : "outros",
      ...(idConta ? { contaId: idConta } : {}),
      ...(perfil === "negocio" ? { perfil: "negocio" } : {}),
      data: i.data
    }))

    const ids = new Set(novas.map((t) => t.id))

    setTransacoes((atuais) => [...atuais, ...novas])
    setImportarAberto(false)

    mostrarAviso(
      `${contar(novas.length, "transação importada", "transações importadas")}`,
      "info",
      () => {
        setTransacoes((atuais) => atuais.filter((t) => !ids.has(t.id)))
        fecharAviso()
      }
    )
  }

  // Contas e transferências

  function salvarConta({ id, nome, tipo, saldoInicial, cor }) {

    if (id) {
      setContas((atuais) => atuais.map((c) => (c.id === id ? { ...c, nome, tipo, saldoInicial, cor } : c)))
      mostrarAviso("Conta atualizada")
      return
    }

    setContas((atuais) => [...atuais, { id: novoId(), nome, tipo, saldoInicial, cor }])
    mostrarAviso("Conta criada")
  }

  function excluirConta(id) {

    // As transações ficam no histórico, só deixam de pertencer à conta
    setTransacoes((atuais) => atuais.map((t) => (t.contaId === id ? semConta(t) : t)))
    setRecorrentes((atuais) => atuais.map((r) => (r.contaId === id ? semConta(r) : r)))
    setTransferencias((atuais) => atuais.filter((t) => t.de !== id && t.para !== id))
    setForm((atual) => (atual.contaId === id ? { ...atual, contaId: "" } : atual))
    setContas((atuais) => atuais.filter((c) => c.id !== id))

    mostrarAviso("Conta excluída")
  }

  function transferir({ de, para, valor, data, nota }) {

    const erro = validarTransferencia({ de, para, valor }, contas)

    if (erro) {
      mostrarAviso(erro, "erro")
      return
    }

    setTransferencias((atuais) => [
      ...atuais,
      { id: novoId(), de, para, valor: arredondar(Number(valor)), data: dataParaIso(data), nota: nota.trim() }
    ])

    mostrarAviso("Transferência registrada")
  }

  function excluirTransferencia(id) {
    setTransferencias((atuais) => atuais.filter((t) => t.id !== id))
    mostrarAviso("Transferência desfeita")
  }

  function atribuirSemConta(contaId) {

    if (!contas.some((c) => c.id === contaId)) {
      return
    }

    const ids = new Set(contas.map((c) => c.id))

    setTransacoes((atuais) => atuais.map((t) => (
      t.categoria !== "caixinha" && (!t.contaId || !ids.has(t.contaId)) ? { ...t, contaId } : t
    )))

    mostrarAviso("Transações atribuídas à conta")
  }

  // Dívidas e empréstimos

  function salvarDivida({ id, tipo, pessoa, valor, descricao, vencimento }) {

    const dados = {
      tipo,
      pessoa: pessoa.trim(),
      valor: arredondar(valor),
      descricao: descricao.trim(),
      vencimento
    }

    if (id) {
      setDividas((atuais) => atuais.map((d) => (d.id === id ? { ...d, ...dados } : d)))
      mostrarAviso("Dívida atualizada")
      return
    }

    setDividas((atuais) => [
      ...atuais,
      { id: novoId(), ...dados, criadaEm: new Date().toISOString(), pagamentos: [] }
    ])

    mostrarAviso("Dívida adicionada")
  }

  function excluirDivida(id) {
    setDividas((atuais) => atuais.filter((d) => d.id !== id))
    mostrarAviso("Dívida excluída")
  }

  function pagarDivida(id, valor, lancar) {

    const divida = dividas.find((d) => d.id === id)

    if (!divida) {
      return
    }

    const erro = validarPagamento(divida, valor)

    if (erro) {
      mostrarAviso(erro, "erro")
      return
    }

    const pagamento = {
      id: novoId(),
      valor: arredondar(Number(valor)),
      data: new Date().toISOString()
    }

    if (lancar) {
      const transacao = transacaoDoPagamento(divida, pagamento, novoId())
      pagamento.transacaoId = transacao.id
      setTransacoes((atuais) => [...atuais, transacao])
    }

    const atualizada = comPagamento(divida, pagamento)
    const quitou = arredondar(atualizada.pagamentos.reduce((s, p) => s + p.valor, 0)) >= divida.valor

    setDividas((atuais) => atuais.map((d) => (d.id === id ? comPagamento(d, pagamento) : d)))

    mostrarAviso(quitou ? "Dívida quitada!" : "Pagamento registrado")
  }

  function desfazerPagamentoDivida(id, idPagamento) {

    const divida = dividas.find((d) => d.id === id)
    const pagamento = divida?.pagamentos.find((p) => p.id === idPagamento)

    if (!pagamento) {
      return
    }

    // Se o pagamento tinha virado uma transação, ela some junto
    if (pagamento.transacaoId) {
      setTransacoes((atuais) => atuais.filter((t) => t.id !== pagamento.transacaoId))
    }

    setDividas((atuais) => atuais.map((d) => (d.id === id ? semPagamento(d, idPagamento) : d)))
    mostrarAviso("Pagamento desfeito")
  }

  // Cartões e faturas

  function salvarCartao({ id, nome, fechamento, vencimento, cor }) {

    if (id) {
      setCartoes((atuais) =>
        atuais.map((c) => (c.id === id ? { ...c, nome, fechamento, vencimento, cor } : c))
      )
      mostrarAviso("Cartão atualizado")
      return
    }

    setCartoes((atuais) => [...atuais, { id: novoId(), nome, fechamento, vencimento, cor }])
    mostrarAviso("Cartão criado")
  }

  function excluirCartao(id) {

    // As compras ficam no histórico, só deixam de pertencer ao cartão
    setTransacoes((atuais) => atuais.map((t) => (t.cartaoId === id ? semCartao(t) : t)))
    setRecorrentes((atuais) => atuais.map((r) => (r.cartaoId === id ? semCartao(r) : r)))
    setFaturasPagas((atuais) => atuais.filter((x) => !x.startsWith(`${id}|`)))
    setForm((atual) => (atual.cartaoId === id ? { ...atual, cartaoId: "" } : atual))
    setCartoes((atuais) => atuais.filter((c) => c.id !== id))

    mostrarAviso("Cartão excluído")
  }

  function alternarFaturaPaga(cartaoId, chave) {

    const marca = chaveFatura(cartaoId, chave)
    const estavaPaga = faturasPagas.includes(marca)

    setFaturasPagas((atuais) =>
      estavaPaga ? atuais.filter((x) => x !== marca) : [...atuais, marca]
    )

    mostrarAviso(estavaPaga ? "Pagamento desfeito" : "Fatura marcada como paga")
  }

  // Categorias personalizadas

  function salvarCategoria({ id, nome, icone, cor }) {

    if (id) {
      setCategoriasExtras((atuais) =>
        atuais.map((c) => (c.id === id ? { ...c, nome, icone, cor } : c))
      )
      mostrarAviso("Categoria atualizada")
      return
    }

    setCategoriasExtras((atuais) => [
      ...atuais,
      { id: novaChaveCategoria(), nome, icone, cor }
    ])

    mostrarAviso("Categoria criada")
  }

  function excluirCategoria(id) {

    const nome = nomeCategoria(id)

    const usadas = transacoes.filter((t) => t.categoria === id).length

    const pergunta = usadas > 0
      ? `Excluir "${nome}"? As ${usadas} transações dela passam para "Outros".`
      : `Excluir "${nome}"?`

    if (!window.confirm(pergunta)) {
      return
    }

    // Nada fica sem categoria: o que usava ela vira "Outros"
    setTransacoes((atuais) =>
      atuais.map((t) => (t.categoria === id ? { ...t, categoria: "outros" } : t))
    )

    setRecorrentes((atuais) =>
      atuais.map((r) => (r.categoria === id ? { ...r, categoria: "outros" } : r))
    )

    setOrcamentos((atuais) =>
      Object.fromEntries(Object.entries(atuais).filter(([chave]) => chave !== id))
    )

    setForm((atual) => (atual.categoria === id ? { ...atual, categoria: "" } : atual))
    setCategoriasExtras((atuais) => atuais.filter((c) => c.id !== id))

    mostrarAviso("Categoria excluída")
  }

  // Backup

  function exportarBackup() {
    baixarBackup({ transacoes, caixinhas, cdi, pctCdi, orcamentos, recorrentes, categoriasExtras, cartoes, faturasPagas, dividas, contas, transferencias, metaGasto })
    setUltimoBackup(Date.now())
    mostrarAviso("Backup exportado")
  }

  async function criarCopiaNuvem() {
    try {
      await copiasNuvem.criarAgora()
      mostrarAviso("Cópia criada na nuvem")
    } catch (erro) {
      mostrarAviso(erro?.code === "permission-denied" ? "Publique as regras novas do Firestore para usar as cópias" : (erro?.message || "Não foi possível criar a cópia"), "erro")
    }
  }

  async function restaurarCopiaNuvem(id) {
    try {
      const texto = await copiasNuvem.conteudoDe(id)
      await importarBackup(new File([texto], "copia.json", { type: "application/json" }))
    } catch (erro) {
      mostrarAviso(erro instanceof Error ? erro.message : "Não foi possível restaurar a cópia", "erro")
    }
  }

  const meuIdAparelho = idDoAparelho()

  function sairAparelho(id) {
    setAparelhos((atual) => pedirSaida(atual, id, meuIdAparelho, Date.now()))
    mostrarAviso("Pedido enviado: o aparelho sai quando o app estiver aberto lá")
  }

  function sairDosOutros() {
    setAparelhos((atual) => pedirSaidaDosOutros(atual, meuIdAparelho, Date.now()))
    mostrarAviso("Pedido enviado aos outros aparelhos")
  }

  function removerDaLista(id) {
    setAparelhos((atual) => removerAparelho(atual, id, meuIdAparelho))
  }

  function desfazerAtividade(entrada) {
    if (!podeReverter(entrada, transacoes)) {
      return
    }

    setTransacoes((atuais) => reverter(atuais, entrada))
    mostrarAviso(entrada.a === "excluiu" ? "Lançamento trazido de volta" : "Edição desfeita")
  }

  async function importarBackup(arquivo) {

    try {
      const backup = await lerBackup(arquivo)

      const idsTransacoes = new Set(transacoes.map((t) => t.id))
      const idsCaixinhas = new Set(caixinhas.map((c) => c.id))

      const novasTransacoes = backup.transacoes
        .filter((t) => !idsTransacoes.has(t.id)).length

      const novasCaixinhas = backup.caixinhas
        .filter((c) => !idsCaixinhas.has(c.id)).length

      const idsRecorrentes = new Set(recorrentes.map((r) => r.id))

      const novasRecorrentes = backup.recorrentes
        .filter((r) => !idsRecorrentes.has(r.id)).length

      // Limites só entram nas categorias que ainda não têm
      const novosLimites = Object.keys(backup.orcamentos)
        .filter((c) => !(c in orcamentos)).length

      const idsCategorias = new Set(categoriasExtras.map((c) => c.id))

      const novasCategorias = backup.categoriasExtras
        .filter((c) => !idsCategorias.has(c.id)).length

      const idsCartoes = new Set(cartoes.map((c) => c.id))

      const novosCartoes = backup.cartoes
        .filter((c) => !idsCartoes.has(c.id)).length

      const idsDividas = new Set(dividas.map((d) => d.id))

      const novasDividas = backup.dividas
        .filter((d) => !idsDividas.has(d.id)).length

      const idsContas = new Set(contas.map((c) => c.id))

      const novasContas = backup.contas
        .filter((c) => !idsContas.has(c.id)).length

      const idsTransf = new Set(transferencias.map((t) => t.id))

      const novasTransf = backup.transferencias
        .filter((t) => !idsTransf.has(t.id)).length

      const metaNova = !(metaGasto > 0) && backup.metaGasto > 0

      if (
        !metaNova && novasTransacoes === 0 && novasCaixinhas === 0 &&
        novasRecorrentes === 0 && novosLimites === 0 &&
        novasCategorias === 0 && novosCartoes === 0 && novasDividas === 0 &&
        novasContas === 0 && novasTransf === 0
      ) {
        mostrarAviso("Nada novo no backup: seus dados já estão aqui")
        return
      }

      // Só entra o que falta; o que já existe fica como está
      setTransacoes((atuais) => unirPorId(atuais, backup.transacoes))
      setCaixinhas((atuais) => unirPorId(atuais, backup.caixinhas))
      setRecorrentes((atuais) => unirPorId(atuais, backup.recorrentes))
      setOrcamentos((atuais) => ({ ...backup.orcamentos, ...atuais }))
      setCategoriasExtras((atuais) => unirPorId(atuais, backup.categoriasExtras))
      setCartoes((atuais) => unirPorId(atuais, backup.cartoes))
      setFaturasPagas((atuais) => limparFaturasPagas([...atuais, ...backup.faturasPagas]))
      setDividas((atuais) => limparDividas(unirPorId(atuais, backup.dividas)))
      setContas((atuais) => limparContas(unirPorId(atuais, backup.contas)))
      setTransferencias((atuais) => limparTransferencias(unirPorId(atuais, backup.transferencias)))
      setMetaGasto((atual) => (atual > 0 ? atual : backup.metaGasto))

      mostrarAviso(
        "Backup importado: " +
        contar(novasTransacoes, "transação", "transações") + " e " +
        contar(novasCaixinhas, "caixinha", "caixinhas")
      )

    } catch (erro) {
      mostrarAviso(
        erro instanceof Error ? erro.message : "Não foi possível importar o backup",
        "erro"
      )
    }
  }

  // Desejos (o carrinho): comprar vira saída no saldo, se a pessoa quiser

  function comprarDesejo(desejo, dados) {
    const valor = arredondar(Number(dados.valor))
    const dataIso = dataParaIso(dados.data)
    let ids = []

    if (dados.descontar) {
      const base = {
        id: novoId(),
        descricao: desejo.nome,
        valor,
        tipo: "saida",
        categoria: categoriaCompativel(dados.categoria, "saida") ? dados.categoria : "outros",
        ...(perfil === "pessoal" && dados.cartaoId ? { cartaoId: dados.cartaoId } : {}),
        ...(perfil === "pessoal" && dados.contaId ? { contaId: dados.contaId } : {}),
        ...(perfil === "negocio" ? { perfil: "negocio" } : {}),
        data: dataIso
      }

      const parcelas = Math.min(Math.max(Math.floor(Number(dados.parcelas)) || 1, 1), MAX_PARCELAS)

      const lancamentos = parcelas >= 2
        ? gerarParcelas({ ...base, valorTotal: valor }, base.data, parcelas).map((t) => (perfil === "negocio" ? { ...t, perfil: "negocio" } : t))
        : [base]

      ids = lancamentos.map((t) => t.id)
      setTransacoes((atuais) => [...atuais, ...lancamentos])
    }

    const original = desejo

    setDesejos((atuais) => atuais.map((d) => (d.id === desejo.id ? marcarComprado(d, { valor, data: dataIso, transacaoIds: ids }) : d)))

    mostrarAviso(
      dados.descontar ? "Compra registrada e descontada do saldo" : "Compra registrada (o saldo não mudou)",
      "info",
      () => {
        if (ids.length > 0) {
          const doConjunto = new Set(ids)
          setTransacoes((atuais) => atuais.filter((t) => !doConjunto.has(t.id)))
        }

        setDesejos((atuais) => atuais.map((d) => (d.id === original.id ? original : d)))
        fecharAviso()
      }
    )
  }

  function desfazerCompraDesejo(desejo) {
    const ids = new Set(desejo.compra?.transacaoIds || [])

    if (ids.size > 0) {
      setTransacoes((atuais) => atuais.filter((t) => !ids.has(t.id)))
    }

    setDesejos((atuais) => atuais.map((d) => (d.id === desejo.id ? reverterCompraDesejo(d) : d)))
    mostrarAviso("Compra desfeita. O item voltou para a lista")
  }

  function guardarParaDesejo(desejo) {
    const prazo = new Date()
    prazo.setMonth(prazo.getMonth() + 3)

    const ok = criarCaixinha({
      nome: desejo.nome,
      emoji: "🎁",
      metaValor: String(desejo.preco),
      metaData: paraInputData(prazo.toISOString())
    })

    if (ok) {
      mostrarAviso("Caixinha criada com meta de 3 meses. Ajuste a data na tela Caixinhas")
    }
  }

  // Caixinhas

  function criarCaixinha({ nome, emoji, metaValor, metaData }) {

    if (nome.trim() === "") {
      mostrarAviso("Dê um nome para a caixinha", "erro")
      return false
    }

    const temMeta = metaValor !== ""

    if (temMeta && (!(Number(metaValor) > 0) || metaData === "")) {
      mostrarAviso("Informe o valor e a data da meta", "erro")
      return false
    }

    setCaixinhas((atuais) => [
      ...atuais,
      {
        id: novoId(),
        nome: nome.trim().slice(0, 30),
        emoji,
        saldo: 0,
        meta: temMeta ? { valor: Number(metaValor), data: metaData } : null,
        historico: []
      }
    ])

    mostrarAviso("Caixinha criada")
    return true
  }

  function movimentarCaixinha(id, tipoMov, valorMov) {

    const caixinha = caixinhas.find((c) => c.id === id)

    if (!caixinha) {
      return
    }

    if (!(valorMov > 0)) {
      mostrarAviso("Digite um valor válido", "erro")
      return
    }

    valorMov = arredondar(valorMov)

    if (tipoMov === "retirar" && valorMov > caixinha.saldo) {
      mostrarAviso("Saldo insuficiente na caixinha", "erro")
      return
    }

    const guardando = tipoMov === "guardar"
    const data = new Date().toISOString()

    setCaixinhas((atuais) => atuais.map((c) => {
      if (c.id !== id) {
        return c
      }

      return {
        ...c,
        saldo: arredondar(guardando ? c.saldo + valorMov : c.saldo - valorMov),
        historico: [
          { id: novoId(), tipo: tipoMov, valor: valorMov, data },
          ...c.historico
        ]
      }
    }))

    // O dinheiro sai (ou volta) do saldo principal
    setTransacoes((atuais) => [
      ...atuais,
      {
        id: novoId(),
        descricao: `${guardando ? "Guardado em" : "Retirado de"} ${caixinha.nome}`,
        valor: valorMov,
        tipo: guardando ? "saida" : "entrada",
        categoria: "caixinha",
        data
      }
    ])

    mostrarAviso(guardando ? "Dinheiro guardado" : "Dinheiro retirado")
  }

  function excluirCaixinha(id) {

    const indice = caixinhas.findIndex((c) => c.id === id)

    if (indice === -1) {
      return
    }

    const caixinha = caixinhas[indice]

    // O que estava guardado volta para o saldo principal
    const resgate = caixinha.saldo > 0
      ? {
          id: novoId(),
          descricao: `Resgate de ${caixinha.nome}`,
          valor: caixinha.saldo,
          tipo: "entrada",
          categoria: "caixinha",
          data: new Date().toISOString()
        }
      : null

    if (resgate) {
      setTransacoes((atuais) => [...atuais, resgate])
    }

    setCaixinhas((atuais) => atuais.filter((c) => c.id !== id))

    mostrarAviso(
      resgate
        ? "Caixinha excluída e valor devolvido ao saldo"
        : "Caixinha excluída",
      "info",
      () => {
        // Desfazer: a caixinha volta e o resgate some
        setCaixinhas((atuais) => {
          if (atuais.some((c) => c.id === caixinha.id)) {
            return atuais
          }

          const copia = [...atuais]
          copia.splice(Math.min(indice, copia.length), 0, caixinha)
          return copia
        })

        if (resgate) {
          setTransacoes((atuais) => atuais.filter((t) => t.id !== resgate.id))
        }

        fecharAviso()
      }
    )
  }

  // Atalhos de teclado (só com o app aberto, depois do login e da sincronização)

  // Acessibilidade: "pular para o conteúdo" e foco no conteúdo ao trocar de aba
  function irParaConteudo(evento) {
    evento.preventDefault()
    document.getElementById("conteudo")?.focus()
  }

  useEffect(() => {
    const ativo = document.activeElement

    // Só move o foco se a pessoa veio do menu (não atrapalha quem está digitando)
    if (!ativo || ativo === document.body || ativo.closest?.(".sidebar")) {
      document.getElementById("conteudo")?.focus({ preventScroll: true })
    }
  }, [aba])

  // Título da página muda com a aba (aparece no histórico e nas abas do navegador)
  useEffect(() => {
    const nome = ABAS.find((a) => a.id === aba)?.nome
    document.title = bloqueio.bloqueado ? "Bloqueado · Controle Financeiro" : aba === "inicio" || !nome ? "Controle Financeiro" : `${nome} · Controle Financeiro`
  }, [aba, bloqueio.bloqueado])

  // Animação de entrada: o login sai com uma onda e, quando o app abre, as peças aparecem em cascata
  const viuLogin = useRef(false)
  const jaEntrou = useRef(false)
  const [loginSaindo, setLoginSaindo] = useState(false)
  const [entrando, setEntrando] = useState(false)
  const [intro, setIntro] = useState(false)

  // "Bem-vindo de volta": aparece quando o app abre já conectado (uma vez por sessão do navegador)
  const [querBoasVindas, setQuerBoasVindas] = useLocalStorage("boasVindas", true)
  const [boasVindasVista, setBoasVindasVista] = useState(() => {
    try { return sessionStorage.getItem("boasVindasVista") === "1" } catch { return false }
  })

  function marcarBoasVindas() {
    try { sessionStorage.setItem("boasVindasVista", "1") } catch { /* sem armazenamento */ }
    setBoasVindasVista(true)
  }
  const [introLiberada, setIntroLiberada] = useState(false)

  // Convite do tutorial: só aparece depois de a tela ficar livre por uns segundos
  const tutorialLivre = deveConvidar({
    escolha: tutorialEscolha,
    logado: Boolean(usuario),
    sincronizado,
    bloqueado: bloqueio.bloqueado,
    ocupado: intro || ajudaAberta || tutorialAberto || (querBoasVindas !== false && !boasVindasVista)
  })

  useEffect(() => {
    if (!tutorialLivre) { setConviteAtrasado(false); return }
    const id = setTimeout(() => setConviteAtrasado(true), 2500)
    return () => clearTimeout(id)
  }, [tutorialLivre])

  function fecharTutorial(escolha) {
    setTutorialAberto(false)
    setTutorialEscolha(escolhaValida(escolha) || "visto")
  }

  useEffect(() => {
    if (!verificandoLogin && !usuario) {
      viuLogin.current = true
      jaEntrou.current = false
    }
  }, [verificandoLogin, usuario])

  useEffect(() => {
    if (!usuario || !viuLogin.current) {
      return undefined
    }

    viuLogin.current = false

    // Acabou de entrar pela tela de login: não precisa de outra boas-vindas
    marcarBoasVindas()

    if (modoLeve) {
      return undefined
    }

    setLoginSaindo(true)
    setIntro(true)
    setIntroLiberada(false)

    const timer = setTimeout(() => setLoginSaindo(false), 850)
    return () => clearTimeout(timer)
  }, [usuario, modoLeve])

  // A intro só aparece se não houver erro de sincronização nem bloqueio por PIN
  const introVisivel = intro && !loginSaindo && !modoLeve && !erroSincronia && !bloqueio.bloqueado && Boolean(usuario)

  // O app só é desenhado depois que a intro liberou (tempo mínimo + dados chegaram)
  const introAtiva = intro && !modoLeve
  const mostrarBoasVindas = Boolean(usuario) && sincronizado && !bloqueio.bloqueado && !introAtiva && querBoasVindas !== false && !boasVindasVista
  const podeEntrar = Boolean(usuario) && sincronizado && !bloqueio.bloqueado && !mostrarBoasVindas && (!introAtiva || introLiberada)

  useEffect(() => {
    if (!podeEntrar || jaEntrou.current) {
      return undefined
    }

    jaEntrou.current = true

    if (modoLeve) {
      return undefined
    }

    setEntrando(true)
    return undefined
  }, [podeEntrar, modoLeve])

  // A cascata de entrada dura um instante e depois a classe sai
  useEffect(() => {
    if (!entrando) {
      return undefined
    }

    const timer = setTimeout(() => setEntrando(false), 1500)
    return () => clearTimeout(timer)
  }, [entrando])

  // Com o app aberto e sincronizado, baixa as outras telas em segundo plano
  useEffect(() => {
    if (!usuario || !sincronizado) {
      return undefined
    }

    const agendar = window.requestIdleCallback || ((f) => setTimeout(f, 1500))
    const cancelar = window.cancelIdleCallback || clearTimeout

    const id = agendar(() => {
      Object.values(CARREGAR).forEach((carregar) => carregar().catch(() => {}))
    })

    return () => cancelar(id)
  }, [usuario, sincronizado])

  // Foca um campo assim que ele aparecer (a aba nova pode demorar um instante)
  function irParaCampo(seletor) {
    let tentativas = 0

    const timer = setInterval(() => {
      const campo = document.querySelector(seletor)

      if (campo) {
        campo.focus()
        clearInterval(timer)
      } else if (++tentativas > 20) {
        clearInterval(timer)
      }
    }, 50)
  }

  useAtalhos(
    {
      n: () => { mudarAba("nova"); irParaCampo(".campo-descricao input") },
      "/": () => { mudarAba("transacoes"); irParaCampo('input[aria-label="Pesquisar transação"]') },
      i: () => mudarAba("inicio"),
      t: () => mudarAba("transacoes"),
      g: () => mudarAba("graficos"),
      c: () => mudarAba("caixinhas"),
      a: () => mudarAba("avisos"),
      p: () => setPrivado(!privado),
      d: () => setModoEscuro(!modoEscuro),
      "?": () => setAjudaAberta(true)
    },
    Boolean(usuario) && sincronizado && !ajudaAberta && !bloqueio.bloqueado
  )

  // Telas de espera (login, sincronização)

  if (verificandoLogin) {
    return <TelaCarregando etapa={0} modoEscuro={modoEscuro} />
  }

  if (!usuario || loginSaindo) {
    return (
      <Login
        saindo={Boolean(usuario)}
        onEntrar={entrarComGoogle}
        onEntrarEmail={entrarComEmail}
        onCriarConta={criarContaComEmail}
        onRecuperarSenha={recuperarSenha}
        onConvidado={entrarComoConvidado}
        levandoDados={levandoDados}
        onVoltarConvidado={voltarAoConvidado}
        erro={erroLogin}
        modoEscuro={modoEscuro}
        modoLeve={modoLeve}
      />
    )
  }

  // Com PIN ativo, nada do app aparece até destravar
  if (bloqueio.bloqueado) {
    return (
      <TelaBloqueio
        nome={usuario.displayName}
        foto={foto || usuario.photoURL || ""}
        iniciais={iniciais(usuario.displayName, usuario.email)}
        tamanho={bloqueio.config.pin.tam}
        temBiometria={Boolean(bloqueio.config.bio)}
        onPin={bloqueio.destravarComPin}
        onBiometria={bloqueio.destravarComBiometria}
        esperaAtualMs={bloqueio.esperaAtualMs}
        onSair={sair}
        modoEscuro={modoEscuro}
        modoLeve={modoLeve}
      />
    )
  }

  // Intro depois do login: continua na tela por baixo da animação de saída (mesma posição na árvore)
  const noIntro = introVisivel
    ? (
      <TelaIntro
        key="intro"
        nome={primeiroNome(usuario.displayName)}
        pronto={sincronizado}
        onLiberar={() => setIntroLiberada(true)}
        onSaiu={() => setIntro(false)}
      />
    )
    : null

  if (introVisivel && (!sincronizado || !introLiberada)) {
    return <>{null}{noIntro}</>
  }

  if (!sincronizado) {
    return <TelaCarregando etapa={1} modoEscuro={modoEscuro} erro={erroSincronia} nome={primeiroNome(usuario.displayName)} />
  }

  if (mostrarBoasVindas) {
    return (
      <TelaBoasVindas
        nome={primeiroNome(usuario.displayName)}
        convidado={convidado}
        onEntrar={marcarBoasVindas}
        onSair={sair}
        onCriarConta={criarContaDoConvidado}
      />
    )
  }

  // Topo da tela: o título muda com a aba (no Início é a saudação)
  const mostrarMes = !["nova", "negocio", "grupos", "desejos", "caixinhas", "contas", "planejar", "relatorios", "futuro", "avisos", "perfil"].includes(aba) && mesesDisponiveis.length > 0

  const nomeMesAtivo = mesAtivo === "todos" ? "" : nomeMes(mesAtivo).split(" de ")[0].toLowerCase()
  const lancamentosDoMes = transacoesDoMes.filter((t) => t.tipo === "saida" && t.categoria !== "caixinha").length

  const tituloTela = aba === "inicio"
    ? saudacao(usuario?.displayName)
    : aba === "graficos"
      ? "Para onde foi o dinheiro"
      : ABAS.find((a) => a.id === aba)?.nome ?? ""

  const subtituloTela = aba === "graficos" && totalGastos > 0
    ? `${brl(totalGastos)} em ${contar(lancamentosDoMes, "lançamento", "lançamentos")} ${nomeMesAtivo ? `de ${nomeMesAtivo}` : "no total"}`
    : ""

  // O que aparece na tela

  const classesApp = ["app", perfil === "negocio" && "perfil-negocio", modoEscuro && "modo-escuro", privado && "privado", modoLeve && "modo-leve", entrando && "app-entrada"]
    .filter(Boolean)
    .join(" ")

  return (
    <>
    <div className={classesApp}>

      <a href="#conteudo" className="pular-conteudo" onClick={irParaConteudo}>Pular para o conteúdo</a>

      <Sidebar abas={abasComSelo} aba={aba} onMudar={mudarAba} estilo={estiloMenu} />

      <main className="conteudo" id="conteudo" tabIndex={-1}>

        <Header
          titulo={tituloTela}
          subtitulo={subtituloTela}
          utilidades={
            <>
            {!convidado && (
              <StatusNuvem
                {...estadoNuvem({ online, enviando, erroEnvio, erroEscuta })}
                onTentar={tentarDeNovo}
              />
            )}

            {podeInstalar && (
              <button className="btn-instalar" onClick={instalar}>
                <Icone nome="baixar" tamanho={16} />
                Instalar app
              </button>
            )}

            {bloqueio.config.pin && (
              <button
                className="btn-olho"
                onClick={bloqueio.bloquearAgora}
                aria-label="Bloquear o app agora"
                title="Bloquear agora"
              >
                <Icone nome="cadeado" tamanho={18} />
              </button>
            )}

            <button
              className="btn-olho btn-atalhos"
              onClick={() => setAjudaAberta(true)}
              aria-label="Atalhos de teclado"
              title="Atalhos de teclado (?)"
            >
              ?
            </button>

            <button
              className="btn-olho"
              onClick={() => setPrivado(!privado)}
              aria-label={privado ? "Mostrar valores" : "Ocultar valores"}
              title={privado ? "Mostrar valores" : "Ocultar valores"}
            >
              <Icone nome={privado ? "olhoOff" : "olho"} tamanho={18} />
            </button>

            <button
              className="btn-tema"
              role="switch"
              aria-checked={modoEscuro}
              aria-label="Alternar modo escuro"
              onClick={() => setModoEscuro(!modoEscuro)}
            >
              <span className="btn-tema-bolinha">
                <Icone nome={modoEscuro ? "lua" : "sol"} tamanho={15} />
              </span>
            </button>

            {convidado ? (
              <button className="btn-sair" onClick={criarContaDoConvidado} title="Guardar meus dados numa conta">
                Criar conta
              </button>
            ) : (
              <button className="btn-sair" onClick={sair} title={usuario.email}>
                Sair
              </button>
            )}
            </>
          }
          direita={
            <>
            <div className="seletor-perfil" role="group" aria-label="Perfil">
              <button
                type="button"
                className={perfil === "pessoal" ? "ativo" : ""}
                aria-pressed={perfil === "pessoal"}
                onClick={() => trocarPerfil("pessoal")}
              >
                Pessoal
              </button>

              <button
                type="button"
                className={perfil === "negocio" ? "ativo" : ""}
                aria-pressed={perfil === "negocio"}
                onClick={() => trocarPerfil("negocio")}
              >
                Meu negócio
              </button>
            </div>

            {mostrarMes && (
              <select
                className="seletor-mes"
                value={mesAtivo}
                onChange={(e) => setMes(e.target.value)}
                aria-label="Filtrar por mês"
              >
                <option value="todos">Todos os meses</option>
                {mesesDisponiveis.map((m) => (
                  <option key={m} value={m}>{nomeMes(m)}</option>
                ))}
              </select>
            )}
            </>
          }
        />

        {convidado && (
          <div className="banner-convidado" role="status">
            <span>Modo convidado: seus dados ficam só neste aparelho.</span>
            <button type="button" onClick={criarContaDoConvidado}>Criar conta</button>
          </div>
        )}

        {atualizacaoDisponivel && (
          <div className="banner-atualizacao" role="status">
            <span>Nova versão do app disponível.</span>
            <button type="button" onClick={atualizar}>Atualizar</button>
          </div>
        )}

        <div className="aba" key={aba}>
         <LimiteDeErro compacto>
          <Suspense fallback={<CarregandoAba />}>

          {aba === "inicio" && (
            <>
              {!boasVindasVistas && visiveis.length === 0 && (
                <BoasVindas
                  onComecar={() => { setBoasVindasVistas(true); mudarAba("nova") }}
                  onDispensar={() => setBoasVindasVistas(true)}
                />
              )}

              <LancamentoRapido transacoes={visiveis} onLancar={lancarRapido} />

              <div className="ini-grade">
                <Resumo
                  saldo={saldo}
                  entradas={entradas}
                  saidas={saidas}
                  animar={!modoLeve}
                  rotulo={nomeMesAtivo ? `Saldo de ${nomeMesAtivo}` : "Saldo"}
                  mes={String(mesAtivo === "todos" ? new Date().getMonth() + 1 : Number(mesAtivo.split("-")[1]))}
                  micro={`CONTROLE FINANCEIRO  ${String(usuario?.displayName ?? "").toUpperCase()}  ${(mesAtivo === "todos" ? "TODOS OS MESES" : nomeMes(mesAtivo)).toUpperCase()}`}
                />

                <Previsao previsao={previsao} vazia={visiveis.length === 0} onLancar={() => mudarAba("nova")} />
              </div>

              <div className="ini-grade ini-baixo">

                <section className="ini-lista">
                  <div className="secao-topo">
                    <h2>Últimas transações</h2>
                    <button
                      className="link-ver-todas"
                      onClick={() => mudarAba("transacoes")}
                    >
                      Ver todas
                    </button>
                  </div>

                  {ultimasTransacoes.length === 0 && (
                    <Vazio
                      icone="transacoes"
                      titulo="Nada por aqui ainda"
                      acao={{ texto: "Adicionar transação", icone: "adicionar", onClick: () => mudarAba("nova") }}
                    >
                      Lance sua primeira entrada ou saída e ela aparece aqui.
                    </Vazio>
                  )}

                  <Recibo grupos={agruparPorData(ultimasTransacoes)} />
                </section>

                <div className="ini-lado">
                  <MetaCartao
                    gasto={gastoDoMes(visiveis, mesOrcamento)}
                    meta={metaGasto}
                    onAjustar={() => mudarAba("graficos")}
                  />

                  <CaixinhasResumo caixinhas={caixinhas} onAbrir={() => mudarAba("caixinhas")} />
                </div>

              </div>

            </>
          )}

          {aba === "transacoes" && (
            <>
              <LancamentoRapido transacoes={visiveis} onLancar={lancarRapido} />

              <div className="filtros">
                <input
                  type="text"
                  placeholder="Pesquisar transação"
                  aria-label="Pesquisar transação"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />

                <select
                  aria-label="Filtrar por tipo"
                  value={filtroTipo}
                  onChange={(e) => setFiltroTipo(e.target.value)}>
                  <option value="todos">Todos</option>
                  <option value="entrada">Entradas</option>
                  <option value="saida">Saídas</option>
                </select>

                {etiquetasUsadas.length > 0 && (
                  <select
                    aria-label="Filtrar por etiqueta"
                    value={etiquetaFiltrada}
                    onChange={(e) => setFiltroEtiqueta(e.target.value)}>
                    <option value="">Todas as etiquetas</option>
                    {etiquetasUsadas.map((e) => (
                      <option key={e.nome} value={e.nome}>#{e.nome} ({e.qtd})</option>
                    ))}
                  </select>
                )}

                <select
                  aria-label="Ordenar"
                  value={ordenacao}
                  onChange={(e) => setOrdenacao(e.target.value)}>
                  <option value="recentes">Mais recentes</option>
                  <option value="antigas">Mais antigas</option>
                  <option value="maiorValor">Maior valor</option>
                  <option value="menorValor">Menor valor</option>
                </select>

                <button className="btn-exportar" onClick={exportarCSV}>
                  Exportar CSV
                </button>

                <button className="btn-exportar" onClick={exportarPDF}>
                  Relatório PDF
                </button>

                <button className="btn-exportar" onClick={() => setImportarAberto(true)}>
                  <Icone nome="subir" tamanho={16} />
                  Importar extrato
                </button>

                <button className="btn-exportar btn-limpar" onClick={() => setLimparAberto(true)}>
                  <Icone nome="lixeira" tamanho={16} />
                  Limpar
                </button>
              </div>

              {resumoDaEtiqueta && (
                <div className="etq-resumo" role="status">
                  <span className="etq-chip">#{etiquetaFiltrada}</span>

                  <span className="etq-resumo-texto">
                    {transacoesOrdenadas.length} {transacoesOrdenadas.length === 1 ? "lançamento" : "lançamentos"}
                    {resumoDaEtiqueta.saidas > 0 && <> · gastou <strong className="valor-privado saida-texto">{brl(resumoDaEtiqueta.saidas)}</strong></>}
                    {resumoDaEtiqueta.entradas > 0 && <> · recebeu <strong className="valor-privado entrada-texto">{brl(resumoDaEtiqueta.entradas)}</strong></>}
                    {mesAtivo !== "todos" && " neste mês"}
                  </span>

                  <button type="button" className="etq-limpar" onClick={() => setFiltroEtiqueta("")}>
                    Ver todas
                  </button>
                </div>
              )}

              <div className="transacoes">
                {transacoesOrdenadas.length === 0 && (
                  transacoesDoMes.length === 0 ? (
                    <Vazio
                      icone="transacoes"
                      titulo="Nenhuma transação neste mês"
                      acao={{ texto: "Adicionar transação", icone: "adicionar", onClick: () => mudarAba("nova") }}
                    >
                      Troque de mês no topo ou lance uma nova transação.
                    </Vazio>
                  ) : (
                    <Vazio
                      icone="busca"
                      titulo="Nada encontrado"
                      acao={{ texto: "Limpar filtros", onClick: () => { setBusca(""); setFiltroTipo("todos"); setFiltroEtiqueta("") } }}
                    >
                      Nenhuma transação combina com a busca ou o filtro.
                    </Vazio>
                  )
                )}

                {transacoesPorData.map(([data, grupo]) => (
                  <div className="grupo-data" key={data}>

                    <h3 className="titulo-data">
                      <span>{data}</span>
                      <span className={`titulo-data-total valor-privado ${saldoDoDia(grupo) < 0 ? "negativo" : "positivo"}`}>
                        {saldoDoDia(grupo) > 0 ? "+" : saldoDoDia(grupo) < 0 ? "−" : ""}{brl(Math.abs(saldoDoDia(grupo)))}
                      </span>
                    </h3>

                    {grupo.map((transacao) => (
                      <Transacao
                        key={transacao.id}
                        transacao={transacao}
                        onEditar={iniciarEdicao}
                        onExcluir={excluirTransacao}
                        onEtiqueta={setFiltroEtiqueta}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </>
          )}

          {aba === "graficos" && (
            <>
              <ParaOndeFoi transacoes={visiveis} transacoesDoMes={transacoesDoMes} mes={mesAtivo} />

              <h2 className="titulo-secao titulo-espaco">Resumo do ano</h2>

              <ResumoAnual transacoes={visiveis} />

              <h2 className="titulo-secao titulo-espaco">Orçamento</h2>

              <MetaGeral
                key={metaGasto}
                transacoes={visiveis}
                meta={metaGasto}
                mes={mesOrcamento}
                onDefinir={definirMetaGasto}
              />

              <Orcamentos
                transacoes={visiveis}
                orcamentos={orcamentos}
                mes={mesOrcamento}
                onDefinir={definirOrcamento}
              />
            </>
          )}

          {aba === "perfil" && (
            <Perfil
              usuario={usuario}
              foto={foto}
              onTrocarFoto={trocarFoto}
              onRemoverFoto={removerFoto}
              versao={NOVIDADES[0].versao}
              dados={{ transacoes: visiveis, caixinhas, contas, cartoes, dividas }}
              modoEscuro={modoEscuro}
              onModoEscuro={() => setModoEscuro(!modoEscuro)}
              iniciarPrivado={iniciarPrivado}
              onIniciarPrivado={() => setIniciarPrivado(!iniciarPrivado)}
              modoLeve={modoLeve}
              onModoLeve={() => setModoLeve(!modoLeve)}
              boasVindas={querBoasVindas !== false}
              onBoasVindas={() => setQuerBoasVindas(querBoasVindas === false)}
              onVerTutorial={() => setTutorialAberto(true)}
              estiloMenu={estiloMenu}
              onEstiloMenu={setEstiloMenu}
              bloqueio={bloqueio}
              onAviso={mostrarAviso}
              onSalvarNome={salvarNome}
              onEnviarRedefinicao={enviarRedefinicaoDeSenha}
              onSair={sair}
              convidado={convidado}
              onCriarConta={criarContaDoConvidado}
              onApagarConvidado={apagarConvidado}
              onExcluirConta={excluirMinhaConta}
              onExportarBackup={exportarBackup}
              onImportarBackup={importarBackup}
              instalar={<InstalarApp podeInstalar={podeInstalar} onInstalar={instalar} />}
              aparelhos={convidado ? null :
                <Aparelhos
                  aparelhos={limparAparelhos(aparelhos)}
                  meuId={meuIdAparelho}
                  onSair={sairAparelho}
                  onSairDosOutros={sairDosOutros}
                  onRemover={removerDaLista}
                />
              }
              copias={convidado ? null :
                <CopiasNuvem
                  copias={copiasNuvem}
                  historico={historico}
                  descrever={descreverAtividade}
                  podeReverter={(e) => podeReverter(e, transacoes)}
                  onCriar={criarCopiaNuvem}
                  onRestaurar={restaurarCopiaNuvem}
                  onReverter={desfazerAtividade}
                />
              }
            />
          )}

          {aba === "contas" && (
            <Contas
              contas={contas}
              transacoes={transacoes}
              transferencias={transferencias}
              onSalvar={salvarConta}
              onExcluir={excluirConta}
              onTransferir={transferir}
              onExcluirTransferencia={excluirTransferencia}
              onAtribuirSemConta={atribuirSemConta}
            />
          )}

          {aba === "caixinhas" && (
            <>
              <h2 className="titulo-secao">Caixinhas</h2>

              <Caixinhas
                caixinhas={caixinhas}
                cdi={cdi}
                pctCdi={pctCdi}
                onCdi={setCdi}
                onPctCdi={setPctCdi}
                onCriar={criarCaixinha}
                onMovimentar={movimentarCaixinha}
                onExcluir={excluirCaixinha}
              />
            </>
          )}

          {aba === "avisos" && (
            <Avisos
              avisos={avisos}
              lidos={lidosSet}
              atualizacaoDisponivel={atualizacaoDisponivel}
              onAtualizar={atualizar}
              onMarcar={marcarAvisosLidos}
              onAbrir={abrirDoAviso}
            />
          )}

          {aba === "grupos" && perfil === "pessoal" && !convidado && (
            <Grupos
              usuario={usuario}
              onAviso={(texto, tipo) => mostrarAviso(texto, tipo || "info")}
              onLancarParte={({ descricao, valor, data }) => lancarRapido({ descricao, valor, tipo: "saida", categoria: "outros", data })}
            />
          )}

          {aba === "desejos" && (
            <Desejos
              lista={desejos}
              perfil={perfil}
              onMudar={(nova) => setDesejos(limparDesejos(nova))}
              contexto={contextoDesejos}
              contas={perfil === "negocio" ? [] : contas}
              cartoes={perfil === "negocio" ? [] : cartoes}
              onComprar={comprarDesejo}
              onDesfazerCompra={desfazerCompraDesejo}
              onGuardar={perfil === "pessoal" ? guardarParaDesejo : null}
              onAviso={(texto) => mostrarAviso(texto)}
            />
          )}

          {aba === "negocio" && perfil === "negocio" && (
            <Negocio
              transacoes={transacoes}
              negocio={negocio}
              onSalvar={(n) => { setNegocio(limparNegocio(n)); mostrarAviso("Configurações do negócio salvas") }}
            />
          )}

          {aba === "futuro" && (
            <Planejador
              transacoes={visiveis}
              caixinhas={caixinhas}
              cdi={cdi}
              pctCdi={pctCdi}
              cenarios={limparCenarios(cenarios)}
              onSalvar={(c) => setCenarios((atuais) => limparCenarios([c, ...atuais]))}
              onExcluir={(id) => {
                setCenarios((atuais) => atuais.filter((c) => c.id !== id))
                mostrarAviso("Cenário excluído")
              }}
              onAviso={mostrarAviso}
            />
          )}

          {aba === "relatorios" && (
            <Relatorios transacoes={visiveis} onAviso={mostrarAviso} />
          )}

          {aba === "planejar" && (
            <>
              <Compromissos itens={compromissos} />

              <Cartoes
                cartoes={cartoes}
                transacoes={visiveis}
                faturasPagas={faturasPagas}
                onSalvar={salvarCartao}
                onExcluir={excluirCartao}
                onAlternarPaga={alternarFaturaPaga}
              />

              <Dividas
                dividas={dividas}
                onSalvar={salvarDivida}
                onExcluir={excluirDivida}
                onPagar={pagarDivida}
                onDesfazerPagamento={desfazerPagamentoDivida}
              />
            </>
          )}

          {aba === "nova" && (
            <>
              <FormularioTransacao
                historico={visiveis}
                etiquetasUsadas={etiquetasUsadas}
                form={form}
                editando={editandoId !== null}
                cartoes={perfil === "negocio" ? [] : cartoes}
                contas={perfil === "negocio" ? [] : contas}
                negocio={perfil === "negocio"}
                clientes={clientes}
                onAlterar={alterarCampo}
                onSalvar={salvarTransacao}
                onCancelar={cancelarEdicao}
              />

              <Suspense fallback={null}>
                <Recorrentes
                  recorrentes={recorrentesDoPerfil}
                  onExcluir={excluirRecorrente}
                />

                {perfil === "pessoal" && <GerenciarCategorias
                  categorias={categoriasExtras}
                  existentes={todasCategorias().map(([chave, info]) => ({ chave, nome: info.nome }))}
                  onSalvar={salvarCategoria}
                  onExcluir={excluirCategoria}
                />}
              </Suspense>
            </>
          )}

          </Suspense>
         </LimiteDeErro>
        </div>

      </main>

      {tutorialAberto && (
        <Suspense fallback={null}>
          <Tutorial onFechar={fecharTutorial} onIrPara={mudarAba} movimento={!modoLeve} />
        </Suspense>
      )}

      {conviteAtrasado && tutorialLivre && (
        <ConviteTutorial
          onFazer={() => setTutorialAberto(true)}
          onDispensar={() => setTutorialEscolha("adiado")}
        />
      )}

      {ajudaAberta && (
        <Suspense fallback={null}>
          <AjudaAtalhos onFechar={() => setAjudaAberta(false)} onTour={() => { setAjudaAberta(false); setTutorialAberto(true) }} />
        </Suspense>
      )}

      {importarAberto && (
        <Suspense fallback={null}>
          <ImportarExtrato
            transacoes={transacoes}
            contas={contas}
            onImportar={importarExtrato}
            onFechar={() => setImportarAberto(false)}
          />
        </Suspense>
      )}

      {limparAberto && (
        <LimparHistorico
          transacoes={transacoes}
          onOcultar={ocultarTransacoes}
          onRestaurar={restaurarTransacoes}
          onExcluirDeVez={excluirTransacoesDeVez}
          onFechar={() => setLimparAberto(false)}
        />
      )}

      {aviso && (
        <div className={"aviso " + aviso.tipo} key={aviso.id} role="status">
          <span>{aviso.texto}</span>

          {aviso.acao && (
            <button onClick={aviso.acao}>Desfazer</button>
          )}
        </div>
      )}

    </div>

    {/* A intro continua por cima enquanto sai, revelando o app */}
    {noIntro}
    </>
  )
}

function App() {
  return (
    <>
      <AppPrincipal />
      <Legal />
    </>
  )
}

export default App
