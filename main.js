import * as THREE from 'https://unpkg.com/three@0.158/build/three.module.js';
import { OrbitControls } from 'https://unpkg.com/three@0.158/examples/jsm/controls/OrbitControls.js';

/* =========================
   ESCENA
========================= */
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf0f0f0);

scene.add(new THREE.AmbientLight(0xffffff, 0.6));

const light = new THREE.DirectionalLight(0xffffff, 1);
light.position.set(5,10,7);
scene.add(light);

scene.add(new THREE.AxesHelper(5));
scene.add(new THREE.GridHelper(20,20));

const camera = new THREE.PerspectiveCamera(75, innerWidth/innerHeight, 0.1, 1000);
camera.position.set(6,6,6);

const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
renderer.localClippingEnabled = true;

new OrbitControls(camera, renderer.domElement);

function animate(){
  requestAnimationFrame(animate);
  renderer.render(scene,camera);
}
animate();

/* =========================
   LISTAS GLOBALES
========================= */
const funciones = [];
const clippingPlanes = [];
let planoVisual = null;

const inputContainer = document.getElementById("inputs");
let inputId = 0;

/* =========================
   PARSER
========================= */
function parseFuncion(texto){
  return new Function("x","y",`
    return ${texto
      .replaceAll("^","**")
      .replaceAll("pi","Math.PI")
      .replaceAll("sin","Math.sin")
      .replaceAll("cos","Math.cos")
      .replaceAll("tan","Math.tan")
      .replaceAll("sqrt","Math.sqrt")
      .replaceAll("exp","Math.exp")
      .replaceAll("log","Math.log")
    };
  `);
}

/* =========================
   SUPERFICIES
========================= */
function graficarSuperficie(texto){

  const f = parseFuncion(texto);

  const geometry = new THREE.PlaneGeometry(8,8,100,100);
  geometry.rotateX(-Math.PI/2);
  const pos = geometry.attributes.position;

  for(let i=0;i<pos.count;i++){
    const x = pos.getX(i);
    const y = pos.getZ(i);

    let z = 0;
    try{ z = f(x,y); if(!isFinite(z)) z=0; }catch{ z=0; }

    pos.setY(i,z);
  }

  geometry.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color: 0x00aaff,
      transparent:true,
      opacity:0.85,
      side:THREE.DoubleSide,
      clippingPlanes: clippingPlanes
    })
  );

  const wire = new THREE.LineSegments(
    new THREE.WireframeGeometry(geometry),
    new THREE.LineBasicMaterial({color:0x000000,opacity:0.2,transparent:true})
  );

  scene.add(mesh);
  scene.add(wire);
  funciones.push({mesh});
}

/* =========================
   LIMPIAR ESCENA
========================= */
window.limpiarTodo = function(){

  while(scene.children.length>0) scene.remove(scene.children[0]);

  scene.add(new THREE.AmbientLight(0xffffff,0.6));
  const light = new THREE.DirectionalLight(0xffffff,1);
  light.position.set(5,10,7);
  scene.add(light);
  scene.add(new THREE.AxesHelper(5));
  scene.add(new THREE.GridHelper(20,20));

  clippingPlanes.length = 0;
  planoVisual = null;
};

/* =========================
   INPUTS DINÁMICOS
========================= */
window.agregarInput = function(){
  const id = inputId++;
  const div = document.createElement("div");
  div.style.marginBottom="8px";
  div.id="row_"+id;
  div.innerHTML = `
    <input id="f_${id}" value="x*x + y*y"/>
    <button onclick="eliminarInput(${id})">🗑</button>
  `;
  inputContainer.appendChild(div);
};

window.eliminarInput = function(id){
  const div=document.getElementById("row_"+id);
  if(div) div.remove();
};

window.graficarTodo = function(){
  const inputs=inputContainer.querySelectorAll("input");
  inputs.forEach(inp=>{
    if(inp.value) graficarSuperficie(inp.value);
  });
};

agregarInput();

/* =========================
   PLANOS DE CORTE
========================= */
function actualizarPlano(a,b,c,d){

  const plane = new THREE.Plane(new THREE.Vector3(a,b,c), d);
  clippingPlanes.length=0;
  clippingPlanes.push(plane);

  funciones.forEach(obj=>{
    obj.mesh.material.clippingPlanes=clippingPlanes;
    obj.mesh.material.needsUpdate=true;
  });

  dibujarPlanoVisual(a,b,c,d);
}

window.aplicarPlanoUsuario = function(){

  const a=parseFloat(document.getElementById("aPlano").value);
  const b=parseFloat(document.getElementById("bPlano").value);
  const c=parseFloat(document.getElementById("cPlano").value);
  const d=parseFloat(document.getElementById("dPlano").value);

  actualizarPlano(a,b,c,d);
};

/* =========================
   PLANO VISUAL ROJO
========================= */
function dibujarPlanoVisual(a,b,c,d){

  if(planoVisual){
    scene.remove(planoVisual);
    planoVisual.geometry.dispose();
    planoVisual.material.dispose();
  }

  const geometry=new THREE.PlaneGeometry(20,20);
  const material=new THREE.MeshStandardMaterial({
    color:0xff0000,
    transparent:true,
    opacity:0.35,
    side:THREE.DoubleSide
  });

  planoVisual=new THREE.Mesh(geometry,material);

  const normal=new THREE.Vector3(a,b,c).normalize();
  const helper=new THREE.Plane(new THREE.Vector3(a,b,c),d);
  const p=new THREE.Vector3();
  helper.coplanarPoint(p);

  planoVisual.position.copy(p);
  planoVisual.lookAt(p.clone().add(normal));

  scene.add(planoVisual);
}

/* =========================
   QUITAR CORTE
========================= */
window.quitarPlanos = function(){

  clippingPlanes.length=0;

  funciones.forEach(obj=>{
    obj.mesh.material.clippingPlanes=[];
    obj.mesh.material.needsUpdate=true;
  });

  if(planoVisual){
    scene.remove(planoVisual);
    planoVisual=null;
  }
};