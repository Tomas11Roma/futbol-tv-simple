const CONFIG = {
  urlCanalesRemota: 'https://raw.githubusercontent.com/Tomas11Roma/futbol-tv-simple/refs/heads/main/canales.json',
  tiempoOcultarBarraMs: 4500,
  tiempoEsperaVideoMs: 8000
};

const CANALES_LOCALES = [
  {
    id: 'tnt-sports',
    nombre: 'TNT Sports',
    logo: 'https://cdn.aptoide.com/imgs/4/2/f/42f9af941ee13c06b9a90420f2accc64_icon.png',
    fuentes: [
      {
        etiqueta: 'IPTV Directo',
        tipo: 'video',
        url: 'https://nautatv.kozow.com/magma/stream/934.m3u8'
      },
      {
        etiqueta: 'Angulismo',
        tipo: 'web',
        url: 'https://angulismotv.pages.dev/transmision/?c=TNT+Sports&o=0'
      }
    ]
  },
  {
    id: 'espn-premium',
    nombre: 'ESPN Premium',
    logo: 'https://www.clarochile.cl/portal/cl/recursos_contenido/1760536981975-espnpremium.png',
    fuentes: [
      {
        etiqueta: 'IPTV Directo',
        tipo: 'video',
        url: 'https://nautatv.kozow.com/magma/stream/405.m3u8'
      },
      {
        etiqueta: 'Angulismo',
        tipo: 'web',
        url: 'https://angulismotv.pages.dev/transmision/?c=ESPN+Premium&o=0'
      }
    ]
  }
];

const dom = {
  vistaInicio: document.getElementById('vista-inicio'),
  vistaReproductor: document.getElementById('vista-reproductor'),
  grillaCanales: document.getElementById('grilla-canales'),
  btnAtrasFijo: document.getElementById('btn-atras-fijo'),
  marcoWeb: document.getElementById('marco-web'),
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
  temporizadorVideo: null,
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
      // Cae a canales.json local o respaldo embebido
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
    // Respaldo embebido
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
  clearTimeout(estado.temporizadorVideo);

  if (estado.hls) {
    estado.hls.destroy();
    estado.hls = null;
  }

  dom.reproductorVideo.pause();
  dom.reproductorVideo.removeAttribute('src');
  dom.reproductorVideo.load();
  dom.reproductorVideo.classList.remove('visible');

  dom.marcoWeb.src = 'about:blank';
  dom.marcoWeb.classList.remove('visible');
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

function cargarStreamVideo(url) {
  const video = dom.reproductorVideo;
  video.classList.add('visible');

  video.onplaying = () => {
    clearTimeout(estado.temporizadorVideo);
    ocultarEstado();
  };

  video.onerror = () => {
    clearTimeout(estado.temporizadorVideo);
    mostrarEstado('Stream IPTV no disponible en este reproductor');
  };

  if (window.Hls && window.Hls.isSupported() && url.includes('.m3u8')) {
    const hls = new window.Hls({
      enableWorker: true,
      lowLatencyMode: true
    });
    estado.hls = hls;
    hls.loadSource(url);
    hls.attachMedia(video);
    hls.on(window.Hls.Events.MANIFEST_PARSED, () => {
      video.play().catch(() => {
        mostrarEstado('Tocá reproducir o verificá el stream');
      });
    });
    hls.on(window.Hls.Events.ERROR, (_event, data) => {
      if (data && data.fatal) {
        mostrarEstado('Error al cargar el stream HLS');
      }
    });
  } else {
    video.src = url;
    video.play().catch(() => {
      mostrarEstado('No se puede reproducir este stream en este navegador');
    });
  }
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

  if (fuente.tipo === 'video') {
    cargarStreamVideo(fuente.url);
  } else {
    dom.marcoWeb.classList.add('visible');
    dom.marcoWeb.src = fuente.url;

    dom.marcoWeb.onload = () => {
      setTimeout(ocultarEstado, 800);
    };
    setTimeout(ocultarEstado, 3000);
  }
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
