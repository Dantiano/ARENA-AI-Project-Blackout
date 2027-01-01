import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { buildOperatorFigure, type OperatorRole } from '../game/models';
import { getOperatorBlockoutStats, type BlockoutStats } from '../game/assetReview';

const OPERATOR_ROLES: ReadonlyArray<{ id: OperatorRole; label: string }> = [
  { id: 'leader', label: 'Líder' },
  { id: 'sniper', label: 'Sniper' },
  { id: 'heavy', label: 'Pesado' },
  { id: 'medic', label: 'Médica' },
  { id: 'pilot', label: 'Piloto' },
  { id: 'specialist', label: 'Especialista' },
];

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="border border-white/10 bg-black/35 px-3 py-2">
      <p className="text-[10px] uppercase tracking-[0.16em] text-white/45">{label}</p>
      <p className="font-mono-tabular text-sm text-white">{value}</p>
    </div>
  );
}

export function OperatorApprovalScreen() {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const operatorRef = useRef<THREE.Group | null>(null);
  const operatorTargetRef = useRef<THREE.Group | null>(null);
  const [role, setRole] = useState<OperatorRole>('specialist');
  const [stats, setStats] = useState<BlockoutStats | null>(null);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(viewport.clientWidth, viewport.clientHeight, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      setContextLost(true);
    });
    viewport.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x121517);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      38,
      viewport.clientWidth / Math.max(1, viewport.clientHeight),
      0.05,
      24,
    );
    camera.position.set(1.7, 1.5, 2.7);
    camera.lookAt(0, 0.92, 0);

    const hemisphere = new THREE.HemisphereLight(0xdde7f1, 0x5d5546, 1.2);
    scene.add(hemisphere);

    const key = new THREE.DirectionalLight(0xfff0d8, 2.35);
    key.position.set(2.4, 4.2, 2.6);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 0.5;
    key.shadow.camera.far = 12;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xa9c6e5, 0.7);
    rim.position.set(-2.3, 1.8, -2.2);
    scene.add(rim);

    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(2.1, 48),
      new THREE.MeshStandardMaterial({ color: 0x191d20, roughness: 0.92, metalness: 0.02 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(4, 20, 0x596054, 0x2c3236);
    grid.position.y = 0.001;
    scene.add(grid);

    const clock = new THREE.Clock();
    let frameId = 0;
    const animate = () => {
      const delta = clock.getDelta();
      if (operatorTargetRef.current) {
        operatorTargetRef.current.rotation.y += delta * 0.38;
      }
      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    const resize = () => {
      const width = viewport.clientWidth;
      const height = viewport.clientHeight;
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);

    return () => {
      cancelAnimationFrame(frameId);
      observer.disconnect();
      scene.traverse((object) => {
        if (object instanceof THREE.Mesh || object instanceof THREE.GridHelper) {
          object.geometry.dispose();
          const material = object.material;
          if (Array.isArray(material)) material.forEach((entry) => entry.dispose());
          else material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
      sceneRef.current = null;
      operatorRef.current = null;
      operatorTargetRef.current = null;
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const figure = buildOperatorFigure(role);
    const previousFigure = operatorRef.current;
    if (previousFigure) scene.remove(previousFigure);
    scene.add(figure);
    operatorRef.current = figure;
    operatorTargetRef.current = figure;
    setStats(getOperatorBlockoutStats());
  }, [role]);

  return (
    <main className="h-full w-full bg-[#0e1114] text-white">
      <div className="mx-auto flex h-full max-w-[1400px] flex-col p-4 sm:p-6">
        <header className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] uppercase tracking-[0.2em] text-amber-300">
              Aprovação de Blockout · Etapa 1
            </p>
            <h1 className="font-display text-3xl font-bold leading-none sm:text-4xl">
              Operador tático
            </h1>
          </div>
          <button
            type="button"
            onClick={() => window.location.replace(new URL('/', window.location.href))}
            className="border border-white/20 px-4 py-2 text-[11px] uppercase tracking-wider text-white/75 hover:border-amber-300 hover:text-amber-200"
          >
            Voltar
          </button>
        </header>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
          <section className="relative min-h-[46vh] overflow-hidden border border-white/12 bg-black">
            <div ref={viewportRef} className="h-full w-full" aria-label="Turntable do operador" />
            {contextLost && (
              <div className="absolute inset-0 grid place-items-center bg-black/85 p-6 text-center">
                <div>
                  <h2 className="font-display text-2xl font-bold">Contexto WebGL perdido</h2>
                  <p className="mt-2 text-sm text-white/65">Recarregue a página para continuar a inspeção.</p>
                </div>
              </div>
            )}
            <div className="pointer-events-none absolute bottom-4 left-4 border border-amber-300/35 bg-black/75 px-3 py-2 text-[10px] uppercase tracking-[0.14em] text-amber-200">
              Protótipo de silhueta · não é asset final
            </div>
          </section>

          <aside className="flex min-h-0 flex-col gap-4 overflow-y-auto">
            <div className="border border-white/12 bg-white/[0.03] p-4">
              <h2 className="font-display text-xl font-semibold">Variantes</h2>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                {OPERATOR_ROLES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setRole(item.id)}
                    className={`border px-3 py-2 text-xs uppercase tracking-wider transition-colors ${
                      role === item.id
                        ? 'border-amber-300 bg-amber-300/15 text-amber-200'
                        : 'border-white/15 text-white/70 hover:border-amber-300/60'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-white/12 bg-white/[0.03] p-4">
              <h2 className="font-display text-xl font-semibold">Métricas</h2>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Metric label="Altura" value={stats ? `${stats.heightMeters.toFixed(3)} m` : '—'} />
                <Metric label="Malhas" value={stats?.meshes ?? '—'} />
                <Metric label="Triângulos" value={stats?.triangles ?? '—'} />
                <Metric label="Vértices" value={stats?.vertices ?? '—'} />
              </div>
              <p className="mt-3 text-[11px] leading-snug text-white/55">
                Orçamento de produção: até 12.000 triângulos e 2,1 m. Os materiais seguem leitura militar desaturada,
              mas o modelo definitivo será exportado em GLB/GLTF a partir do Blender.
              </p>
            </div>

            <div className="min-h-0 border border-white/12 bg-white/[0.03] p-4">
              <h2 className="font-display text-xl font-semibold">Referência</h2>
              <div className="mt-3 aspect-[16/9] overflow-hidden border border-white/10">
                <img
                  src="/assets/aistudio/Special_ops_operator_with_weapons_0ccd7a71_4d7feb60.jpg"
                  alt="Referência visual de operador tático e arsenal"
                  className="h-full w-full object-cover"
                />
              </div>
              <ul className="mt-3 space-y-1.5 text-[11px] leading-snug text-white/65">
                <li>• Silhueta legível entre 1,7 m e 1,8 m.</li>
                <li>• Colete modular e cabeçote compatíveis com hitzone.</li>
                <li>• Variações de classe sem quebrar a escala.</li>
                <li>• Produção só avança após aprovação visual.</li>
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
