/**
 * Reproductor HLS para Smart TV / Google TV.
 * Lee los canales desde canales.json remoto o local y alterna entre streams .m3u8.
 */

const CONFIG = {
  urlCanalesRemota: 'https://raw.githubusercontent.com/Tomas11Roma/futbol-tv-simple/refs/heads/main/canales.json',
  tiempoOcultarBarraMs: 4500
};

const CANALES_LOCALES = [
  {
    id: 'tnt-sports',
    nombre: 'TNT Sports',
    logo: 'https://brandlogos.net/wp-content/uploads/2022/04/tnt_sports-logo-brandlogos.net_.png',
    fuentes: [
      {
        etiqueta: 'IPTV Principal',
        tipo: 'hls',
        url: 'https://nautatv.kozow.com/magma/stream/934.m3u8'
      },
      {
        etiqueta: 'Respaldo HLS',
        tipo: 'hls',
        url: 'https://a2lja3m.fubo18.com/tntsports/mono.m3u8?token=e6115350302054534d43865092e69c1e7594e706-71-1796888655-1796870655'
      }
    ]
  },
  {
    id: 'espn-premium',
    nombre: 'ESPN Premium',
    logo: 'https://www.netlatin.com.ar/ESPN_Premium_logo.webp',
    fuentes: [
      {
        etiqueta: 'IPTV Principal',
        tipo: 'hls',
        url: 'https://nautatv.kozow.com/magma/stream/405.m3u8'
      },
      {
        etiqueta: 'HLS Pegaso',
        tipo: 'hls',
        url: 'https://nuvia.jns.lol/stremio/play/5694a95b-d42e-4e83-858f-0e6584469273/index.m3u8?ticket=4YvU1rbzQAjQxTGiXreog34TcB9I8K0SkyQlDasIEEblDXCNpayeuGhlBEmCBDV8uiwqGypsrQeApsr7zV2yVFPzymDSxUzxbW7-91bQ0MQUXg5Drv0uAFcMSLG50s8-TXZuLAw2ehiHaXkYtJqhBuB13L5ZGEWbK3QXPZxSfUdNCfCdUHu5VThYg0dmtFC40aGngp98v1v82KmPraOuS90XXB7-hpCqRiqpfl5JF2cWKLaiCtEdvHuKhw_eT7ZfpotlcxbZihD7IJnJKiSFWVNZhxMcMuGEHO3k7RtWNycEpD84C4n9i74y4HDP4HfRn8AWSeH-PG0koa9QxdGhsvRmAZb0XF12trD5IR9BQM0FPegNBDLmzMRCFjdX5FGLMkXg-a1rJW_MpAPgzyEGoFWqbZw'
      },
      {
        etiqueta: 'HLS Hydra',
        tipo: 'hls',
        url: 'https://nuvia.jns.lol/stremio/play/eb916a25-8895-4c9f-b594-e594f68f9278/index.m3u8?ticket=1PvqbPU_0mmrujLtHhpMABtRpb4XrKktyDRMqACnH7CFq61PoHK_y0pvXN0abUPYi-C3YCiLDaPwClx8Oj5HilYE67dxosUe3oUFxvttw0BrrjPcMCHLM1V-fAE4Hzi8LbmP1m_Itsvnvy-DLMqEauRlAgGLCPIh1KRJx_BADGHsVQqTasex-nIDKGoRnSl145RX98zFhi2u--A-b3sGDBRT9rteg9hwLYKyDpm1v0G9HV5xk6f55xwDtigjNAdvlTmT0tBg87Pzv-2czz_QTQqe-m-RB-mS-iGqz4FjmW3sTZgwbKBEZR-HDAXp7YvXbqpNO6Ybtc_liyWnVGxNmMK5xJPUbv4s4PAIUaov1942IldJFZ_-XU0jsvuvvpfpB0nGZGNVywL43JRV-MYnal9HiHw'
      }
    ]
  }
];

const dom = {
  vistaInicio: document.getElementById('vista-inicio'),
  vistaReproductor: document.getElementById('vista-reproductor'),
  grillaCanales: document.getElementById('grilla-canales'),
  btnAtrasFijo: document.getElementById('btn-atras-fijo'),
  reproductorVideo: document.getElementById('reproductor-video'),
  estadoCarga: document.getElementById('estado-carga'),
  textoEstado: document.getElementById('texto-estado'),
  barraControl: document.getElementById('barra-control'),
  nombreCanalActivo: document.getElementById('nombre-canal-activo'),
  etiquetaFuenteActiva: document.getElementById('etiqueta-fuente-activa'),
  btnCambiarFuente: document.getElementById('btn-cambiar-fuente')
};

const estado = {
  canales: [],
  indiceCanalSeleccionado: 0,
  canalActivo: null,
  indiceFuenteActiva: 0,
  temporizadorBarra: null,
  hls: null
};

async function cargarCanales() {
  if (CONFIG.urlCanalesRemota) {
    try {
      const separador = CONFIG.urlCanalesRemota.includes('?') ? '&' : '?';
      const respuesta = await fetch(`${CONFIG.urlCanalesRemota}${separador}v=${Date.now()}`, {
        cache: 'no-store'
      });
      if (respuesta.ok) {
        const datos = await respuesta.json();
        if (Array.isArray(datos) && datos.length > 0) {
          return datos;
        }
      }
    } catch {
      // Cae a canales.json local o embebido
    }
  }

  try {
    const localRes = await fetch(`./canales.json?v=${Date.now()}`, { cache: 'no-store' });
    if (localRes.ok) {
      const datosLocales = await localRes.json();
      if (Array.isArray(datosLocales) && datosLocales.length > 0) {
        return datosLocales;
      }
    }
  } catch {
    // Fallback embebido
  }

  return CANALES_LOCALES;
}

function renderizarCanales() {
  dom.grillaCanales.innerHTML = '';

  estado.canales.forEach((canal, indice) => {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'tarjeta-canal';
    boton.dataset.indice = String(indice);

    const marco = document.createElement('div');
    marco.className = 'marco-logo';

    const img = document.createElement('img');
    img.src = canal.logo;
    img.alt = canal.nombre;
    img.loading = 'eager';

    const titulo = document.createElement('span');
    titulo.className = 'titulo-canal';
    titulo.textContent = canal.nombre;

    marco.appendChild(img);
    boton.appendChild(marco);
    boton.appendChild(titulo);

    boton.addEventListener('click', () => abrirCanal(indice));
    boton.addEventListener('focus', () => {
      estado.indiceCanalSeleccionado = indice;
    });

    dom.grillaCanales.appendChild(boton);
  });

  enfocarTarjeta(0);
}

function enfocarTarjeta(indice) {
  const tarjetas = dom.grillaCanales.querySelectorAll('.tarjeta-canal');
  if (!tarjetas.length) return;

  const total = tarjetas.length;
  estado.indiceCanalSeleccionado = ((indice % total) + total) % total;
  tarjetas[estado.indiceCanalSeleccionado].focus();
}

function mostrarEstado(mensaje) {
  dom.textoEstado.textContent = mensaje;
  dom.estadoCarga.classList.remove('oculto');
}

function ocultarEstado() {
  dom.estadoCarga.classList.add('oculto');
}

function mostrarBarraTemporalmente() {
  dom.barraControl.classList.remove('oculta');
  clearTimeout(estado.temporizadorBarra);
  estado.temporizadorBarra = setTimeout(() => {
    dom.barraControl.classList.add('oculta');
  }, CONFIG.tiempoOcultarBarraMs);
}

function limpiarReproduccion() {
  if (estado.hls) {
    estado.hls.destroy();
    estado.hls = null;
  }

  dom.reproductorVideo.pause();
  dom.reproductorVideo.onplaying = null;
  dom.reproductorVideo.onerror = null;
  dom.reproductorVideo.removeAttribute('src');
  dom.reproductorVideo.load();
  dom.reproductorVideo.classList.remove('visible');
}

function abrirCanal(indiceCanal) {
  const canal = estado.canales[indiceCanal];
  if (!canal || !Array.isArray(canal.fuentes) || !canal.fuentes.length) return;

  estado.indiceCanalSeleccionado = indiceCanal;
  estado.canalActivo = canal;
  estado.indiceFuenteActiva = 0;

  dom.vistaInicio.classList.remove('activa');
  dom.vistaReproductor.classList.add('activa');

  reproducirFuente(0);
}

function volverAInicio() {
  limpiarReproduccion();
  ocultarEstado();
  clearTimeout(estado.temporizadorBarra);

  dom.vistaReproductor.classList.remove('activa');
  dom.vistaInicio.classList.add('activa');
  estado.canalActivo = null;

  enfocarTarjeta(estado.indiceCanalSeleccionado);
}

function cambiarFuente() {
  if (!estado.canalActivo || !estado.canalActivo.fuentes.length) return;
  const siguiente = (estado.indiceFuenteActiva + 1) % estado.canalActivo.fuentes.length;
  reproducirFuente(siguiente);
}

function cargarHls(url) {
  const video = dom.reproductorVideo;
  video.classList.add('visible');

  video.onplaying = () => {
    ocultarEstado();
  };

  video.onerror = () => {
    mostrarEstado('No se pudo reproducir este stream HLS');
  };

  if (video.canPlayType('application/vnd.apple.mpegurl')) {
    video.src = url;
    video.play().catch(() => {
      mostrarEstado('Tocá reproducir o probá otra señal');
    });
    return;
  }

  if (window.Hls && window.Hls.isSupported()) {
    const hls = new window.Hls({
      enableWorker: true,
      lowLatencyMode: false
    });
    estado.hls = hls;

    hls.loadSource(url);
    hls.attachMedia(video);

    hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
      video.play().catch(() => {
        mostrarEstado('Tocá reproducir o probá otra señal');
      });
    });

    hls.on(window.Hls.Events.ERROR, (_event, data) => {
      if (data.fatal) {
        mostrarEstado(`Error HLS (${data.details || 'red'}) — probá otra señal`);
      }
    });
    return;
  }

  mostrarEstado('Este navegador no soporta reproducción HLS');
}

function reproducirFuente(indiceFuente) {
  limpiarReproduccion();
  estado.indiceFuenteActiva = indiceFuente;

  const fuente = estado.canalActivo.fuentes[indiceFuente];
  const totalFuentes = estado.canalActivo.fuentes.length;

  dom.nombreCanalActivo.textContent = estado.canalActivo.nombre;
  dom.etiquetaFuenteActiva.textContent = `${fuente.etiqueta} (${indiceFuente + 1}/${totalFuentes})`;

  mostrarEstado(`Cargando ${fuente.etiqueta}...`);
  mostrarBarraTemporalmente();
  dom.btnAtrasFijo.focus();

  cargarHls(fuente.url);
}

function manejarTeclado(evento) {
  const estaEnInicio = dom.vistaInicio.classList.contains('activa');

  if (estaEnInicio) {
    if (evento.key === 'ArrowRight' || evento.key === 'ArrowDown') {
      evento.preventDefault();
      enfocarTarjeta(estado.indiceCanalSeleccionado + 1);
    } else if (evento.key === 'ArrowLeft' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      enfocarTarjeta(estado.indiceCanalSeleccionado - 1);
    }
    return;
  }

  mostrarBarraTemporalmente();

  if (
    evento.key === 'ArrowUp' ||
    evento.key === 'ArrowDown' ||
    evento.key === 'ChannelUp' ||
    evento.key === 'ChannelDown'
  ) {
    evento.preventDefault();
    cambiarFuente();
  } else if (
    evento.key === 'Backspace' ||
    evento.key === 'Escape' ||
    evento.key === 'BrowserBack'
  ) {
    evento.preventDefault();
    volverAInicio();
  }
}

dom.btnAtrasFijo.addEventListener('click', volverAInicio);
dom.btnCambiarFuente.addEventListener('click', cambiarFuente);
document.addEventListener('keydown', manejarTeclado);

(async function iniciar() {
  estado.canales = await cargarCanales();
  renderizarCanales();
})();
