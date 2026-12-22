import '@fontsource-variable/literata';
import './styles/theme.css';
import { mount } from 'svelte';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import App from './App.svelte';
import { router, navigate } from './router.svelte';
import { handleBackPress } from './lib/platform/backStack';
import { requestPersistence } from './lib/platform/storage';

router.init();
mount(App, { target: document.getElementById('app')! });
void requestPersistence();

if (Capacitor.isNativePlatform()) {
  void CapApp.addListener('backButton', () => {
    if (handleBackPress()) return;
    if (router.depth > 0) history.back();
    else if (router.current.name !== 'ovningar') navigate('/', { replace: true });
    else void CapApp.exitApp();
  });
}
