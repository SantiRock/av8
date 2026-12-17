import { useState, useEffect, useRef } from 'react';
import vertexSource from '../shaders/vertex.glsl?raw';
import './Gallery.css';



// Carga todos los fragment shaders de la galería como texto (se resuelve en build)
const fragments = import.meta.glob('../shaders/*.glsl', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function ShaderCanvas({ name }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas.getContext('webgl');
    if (!gl) return;

    const fragmentSource = fragments[`../shaders/${name}.glsl`];
    if (!fragmentSource) {
      console.error(`No se encontró ../shaders/${name}.glsl`);
      return;
    }

    let raf;

    try {
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertexSource));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragmentSource));
      gl.linkProgram(program);
      gl.useProgram(program);

      // Cuadrado que cubre todo el canvas (clip space)
      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW
      );

      // Usa el nombre del primer attribute que declare tu vertex.glsl


      const uTime = gl.getUniformLocation(program, 'u_time');
      const uRes = gl.getUniformLocation(program, 'u_resolution');
      const start = performance.now();

      const frame = () => {
        const dpr = window.devicePixelRatio || 1;
        const w = Math.floor(canvas.clientWidth * dpr);
        const h = Math.floor(canvas.clientHeight * dpr);
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
        gl.viewport(0, 0, w, h);
        gl.uniform1f(uTime, (performance.now() - start) / 1000);
        gl.uniform2f(uRes, w, h);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        raf = requestAnimationFrame(frame);
      };
      frame();
    } catch (err) {
      console.error(err);
    }

    return () => {
      cancelAnimationFrame(raf);
      // Libera el contexto: los navegadores limitan cuántos pueden existir a la vez
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    };
  }, [name]);

  return <canvas ref={canvasRef} className="gallery__canvas" />;
}

export const Gallery = ({ lang }) => {
  const [current, setCurrent] = useState(null);

  const keys = Object.keys(lang.gallery);

  const close = () => setCurrent(null);
  const prev = () => setCurrent((i) => (i - 1 + keys.length) % keys.length);
  const next = () => setCurrent((i) => (i + 1) % keys.length);

  const currentKey = current !== null ? keys[current] : null;

  return (
    <>
        {keys.map((key, index) => (
          <li key={key}>
            <button
              type="button"
              className="gallery__thumb"
              onClick={() => setCurrent(index)}
            >
              <img
                src={`/imgs/exps/img_${key}.jpg`}
                alt={lang.gallery[key].title}
                className="gallery__img"
              />
              <span className="gallery__name">{lang.gallery[key].title}</span>
            </button>
          </li>
        ))}

      {currentKey && (
        <div
          className="gallery__modal"
          role="dialog"
          aria-modal="true"
          aria-label={lang.gallery[currentKey].title}
          onClick={close}
        >
          <div className="gallery__content" onClick={(e) => e.stopPropagation()}>
            <ShaderCanvas key={currentKey} name={currentKey} />
            <p className="gallery__title">{lang.gallery[currentKey].title}</p>
          </div>

          <button
            type="button"
            className="gallery__btn gallery__close"
            aria-label="Cerrar"
            onClick={(e) => { e.stopPropagation(); close(); }}
          >
            ×
          </button>
          <button
            type="button"
            className="gallery__btn gallery__prev"
            aria-label="Anterior"
            onClick={(e) => { e.stopPropagation(); prev(); }}
          >
            ‹
          </button>
          <button
            type="button"
            className="gallery__btn gallery__next"
            aria-label="Siguiente"
            onClick={(e) => { e.stopPropagation(); next(); }}
          >
            ›
          </button>
        </div>
      )}
    </>
  );
};