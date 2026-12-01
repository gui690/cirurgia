// Ajustes que só valem quando o Elo roda como aplicativo Android.
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { ehApp } from './api.js';

const TELAS_INICIAIS = ['/', '/entrar', '/paciente', '/profissional', '/admin/usuarios'];

export function iniciarNativo() {
  if (!ehApp) return;
  document.documentElement.classList.add('app-nativo');

  StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  StatusBar.setBackgroundColor({ color: '#3E1F86' }).catch(() => {});

  // Botão "voltar" do Android: volta uma tela; na tela inicial, fecha o app.
  App.addListener('backButton', () => {
    if (TELAS_INICIAIS.includes(window.location.pathname)) App.exitApp();
    else window.history.back();
  });
}
