import {scenarios} from './scenarios.js';
// Localized gallery labels. Card markup and behavior come from the real Marao runtime.
export const climateScenarios=scenarios('md_climate_card',{
  countdown:{pt:'Temporizadores',descriptionPt:'Toque em Ligar ou Desligar para abrir os seletores de horas e minutos abaixo do cabeçalho. Use Voltar para regressar ou Iniciar temporizador para confirmar.'},
  'manual-no-reading':{pt:'Sem leitura de temperatura',descriptionPt:'A temperatura aparece como dois traços. Use o interruptor no lugar do seletor de temperatura para ligar ou desligar o aquecimento simulado.'},
  'manual-partial':{pt:'Resposta parcial',descriptionPt:'Desligar continua acessível quando uma saída não responde.'},
  default:{pt:'Predefinido',descriptionPt:'Leitura medida e objetivo com modos disponíveis.'},
  'single-mode':{pt:'Aquecer e desligar',descriptionPt:'Em espera no modo aquecimento, o cartão tem um contorno laranja.'},
  range:{pt:'Intervalo de temperatura',descriptionPt:'Objetivos inferior e superior no modo automático.'},
  off:{pt:'Desligado',descriptionPt:'A leitura medida mantém-se visível.'},
  graph:{pt:'Histórico de temperatura',descriptionPt:'Histórico de temperatura comunicado.'},
  'mode-popup':{pt:'Seletor de modo',descriptionPt:'Toque no modo atual para abrir o seletor abaixo do cabeçalho do termóstato. Os modos aparecem em duas colunas, cada um com um ícone e um nome.'},
  humidity:{pt:'Humidade',descriptionPt:'A leitura do sensor aparece no cartão e nos detalhes.'},
  'inline-modes':{pt:'Modos no cartão',descriptionPt:'Toque no modo atual no cartão para abrir o seletor de duas colunas. Escolha um modo para regressar ao cartão.'},
  rejection:{pt:'Objetivo rejeitado',descriptionPt:'O objetivo comunicado mantém-se após uma rejeição.'},
  loading:{pt:'A carregar',descriptionPt:'A aguardar o estado comunicado.'},
  unknown:{pt:'Estado desconhecido',descriptionPt:'Estado desconhecido e apresentação neutra.'},
  unavailable:{pt:'Indisponível',descriptionPt:'Entidade indisponível e apresentação neutra.'},
  missing:{pt:'Entidade em falta',descriptionPt:'A entidade foi removida ou não existe.'},
  disconnected:{pt:'Sem ligação',descriptionPt:'A ligação está interrompida.'}
});
