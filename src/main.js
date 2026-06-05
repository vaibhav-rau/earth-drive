import * as THREE from "three";
import { geocodeCity } from "./geocode";
import L from "leaflet";

import "leaflet/dist/leaflet.css";

const apiKey = import.meta.env.VITE_CIAT;

if (!apiKey) {
  console.error("Missing VITE_CIAT environment variable");
}

// -------------------- CESIUM ION AUTHENTICATION --------------------
Cesium.Ion.defaultAccessToken = apiKey;

// -------------------- CONFIGURATION STATE (GOLDEN GATE TOLL PLAZA SPAWN) --------------------
let currentLat = 37.8074;
let currentLon = -122.4751;
let carElevation = 0.0;

const METERS_PER_DEGREE_LAT = 111320;

// -------------------- INITIALIZE CESIUM EARTH GRAPHICS --------------------
const viewer = new Cesium.Viewer('cesiumContainer', {
  terrainProvider: null, 
  animation: false,
  timeline: false,
  baseLayerPicker: false,
  sceneModePicker: false,
  navigationHelpButton: false,
  infoBox: false,
  selectionIndicator: false,
  fullscreenButton: false,
  geocoder: false,
  homeButton: false,
  requestRenderMode: false // Maximizes render throughput
});

// Remove camera interactions that conflict with driving mechanics
viewer.scene.screenSpaceCameraController.enableRotate = false;
viewer.scene.screenSpaceCameraController.enableTranslate = false;
viewer.scene.screenSpaceCameraController.enableZoom = false;
viewer.scene.screenSpaceCameraController.enableTilt = false;
viewer.scene.screenSpaceCameraController.enableLook = false;

async function loadPhotorealisticGlobe() {
  try {
    const tileset = await Cesium.Cesium3DTileset.fromIonAssetId(2275207);
    viewer.scene.primitives.add(tileset);
  } catch (error) {
    console.error(`Error streaming Google 3D Tileset: ${error}`);
  }
}
loadPhotorealisticGlobe();

// -------------------- THREE.JS OVERLAY CANVAS SETUP --------------------
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 2000);
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); // Limits performance hits on 4K monitors
renderer.domElement.style.position = 'absolute';
renderer.domElement.style.top = '0';
renderer.domElement.style.left = '0';
renderer.domElement.style.pointerEvents = 'none'; 
renderer.domElement.style.zIndex = '5';
document.body.appendChild(renderer.domElement);

// Cinematic Studio Lighting Setup
scene.add(new THREE.AmbientLight(0xffffff, 2.0));
const mainSun = new THREE.DirectionalLight(0xffffff, 2.5);
mainSun.position.set(150, 400, 100);
scene.add(mainSun);

const fillLight = new THREE.DirectionalLight(0xaaccff, 1.0); // Ambient sky-blue bounce lighting
fillLight.position.set(-150, 100, -100);
scene.add(fillLight);

// -------------------- UI SETUP (SPEEDOMETER & CAMERA OVERLAY) --------------------
const speedo = document.createElement("div");
speedo.style.position = "absolute";
speedo.style.bottom = "30px";
speedo.style.left = "50%";
speedo.style.transform = "translateX(-50%)";
speedo.style.backgroundColor = "rgba(5, 5, 10, 0.9)";
speedo.style.color = "#00ffcc";
speedo.style.fontFamily = "monospace";
speedo.style.fontSize = "32px";
speedo.style.padding = "14px 28px";
speedo.style.borderRadius = "12px";
speedo.style.border = "2px solid #00ffcc";
speedo.style.boxShadow = "0 0 25px rgba(0, 255, 204, 0.35)";
speedo.style.pointerEvents = "none";
speedo.style.textAlign = "center";
speedo.style.zIndex = "100";
speedo.innerHTML = `
  <div style="font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 2px;">Velocity</div>
  <span id="speedNum" style="font-weight: bold;">0</span> <span style="font-size: 18px; color: #fff;">km/h</span>
  <div id="camModeUI" style="font-size: 10px; color: #aaa; margin-top: 5px; letter-spacing: 1px;">CAMERA: CHASE (PRESS C)</div>
  <div style="font-size: 9px; color: #ff5555; margin-top: 6px; letter-spacing: 0.5px; border-top: 1px solid rgba(255,85,85,0.2); padding-top: 4px;">WARNING: Terrain glitching possible in dense cities</div>
`;
document.body.appendChild(speedo);

const speedNum = document.getElementById("speedNum");
const camModeUI = document.getElementById("camModeUI");

// -------------------- 2D LEAFLET MINIMAP --------------------
const map = L.map("map", { zoomControl: false, attributionControl: false }).setView([currentLat, currentLon], 15);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19 }).addTo(map);

const carMarker = L.circleMarker([currentLat, currentLon], {
  radius: 7,
  color: "#00ffcc",
  fillColor: "#00ffcc",
  fillOpacity: 1,
}).addTo(map);

// -------------------- HIGH-DETAIL HYPERCAR MESH GENERATOR --------------------
const carGroup = new THREE.Group();
scene.add(carGroup);

// Premium Materials Array
const glossPaintMat = new THREE.MeshStandardMaterial({ color: 0x00ffaa, roughness: 0.08, metalness: 0.95 }); // Electric Mint Metallic
const carbonFiberMat = new THREE.MeshStandardMaterial({ color: 0x121214, roughness: 0.45, metalness: 0.6 });
const windowGlassMat = new THREE.MeshStandardMaterial({ color: 0x050a10, roughness: 0.0, transparent: true, opacity: 0.85 });
const tireRubberMat = new THREE.MeshStandardMaterial({ color: 0x111112, roughness: 0.9 });
const brushedAlumMat = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.2, metalness: 0.95 });
const crimsonBrakeMat = new THREE.MeshStandardMaterial({ color: 0xe60000, roughness: 0.3, metalness: 0.5 });

// 1. Lower Carbon Structural Underbody Aero Panel
const underbody = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.15, 4.5), carbonFiberMat);
underbody.position.y = 0.22;
carGroup.add(underbody);

// 2. Flared Front Bumper Lip Splitter
const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.08, 0.7), carbonFiberMat);
frontSplitter.position.set(0, 0.16, -2.15);
carGroup.add(frontSplitter);

// 3. Low Slung Wide Main Hypercar Body
const bodyCore = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.45, 3.8), glossPaintMat);
bodyCore.position.set(0, 0.5, -0.1);
carGroup.add(bodyCore);

// 4. Slanted Aerodynamic Hood Wedge
const hoodGeo = new THREE.BoxGeometry(1.9, 0.3, 1.5);
const hoodWedge = new THREE.Mesh(hoodGeo, glossPaintMat);
hoodWedge.position.set(0, 0.4, -1.5);
hoodWedge.rotation.x = 0.15; 
carGroup.add(hoodWedge);

// 5. Flared Wheel Arch Fenders Panels
const archGeo = new THREE.BoxGeometry(0.12, 0.55, 1.1);
const frontLeftArch = new THREE.Mesh(archGeo, glossPaintMat); frontLeftArch.position.set(-0.96, 0.5, -1.25);
const frontRightArch = frontLeftArch.clone(); frontRightArch.position.x = 0.96;
const rearLeftArch = frontLeftArch.clone(); rearLeftArch.position.set(-0.96, 0.5, 1.25);
const rearRightArch = frontLeftArch.clone(); rearRightArch.position.x = 0.96;
carGroup.add(frontLeftArch, frontRightArch, rearLeftArch, rearRightArch);

// 6. Aggressive Side Skirt Flaps
const skirtGeo = new THREE.BoxGeometry(0.1, 0.12, 1.4);
const leftSkirt = new THREE.Mesh(skirtGeo, carbonFiberMat); leftSkirt.position.set(-0.98, 0.2, 0);
const rightSkirt = leftSkirt.clone(); rightSkirt.position.x = 0.98;
carGroup.add(leftSkirt, rightSkirt);

// 7. Panoramic Fighter-Jet Style Cockpit Canopy
const cabinGeo = new THREE.BoxGeometry(1.45, 0.5, 2.0);
const carCabin = new THREE.Mesh(cabinGeo, windowGlassMat);
carCabin.position.set(0, 0.9, 0.1);
carCabin.rotation.x = -0.05;
carGroup.add(carCabin);

const roofPlate = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 1.3), carbonFiberMat);
roofPlate.position.set(0, 1.15, 0.2);
carGroup.add(roofPlate);

// 8. Track-Ready Elevated GT Wing Spoiler
const uprights = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.08), carbonFiberMat);
uprights.position.set(0, 0.85, 1.75);
uprights.rotation.x = -0.35;
const mainWingBlade = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.04, 0.45), carbonFiberMat);
mainWingBlade.position.set(0, 1.05, 1.9);
carGroup.add(uprights, mainWingBlade);

// 9. Rear Racing Diffuser Fins & Dual Metal Exhaust Cylinders
const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.2, 0.4), carbonFiberMat);
diffuser.position.set(0, 0.22, 2.0);
carGroup.add(diffuser);

const exhaustPipeGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.35, 16);
exhaustPipeGeo.rotateX(Math.PI / 2);
const leftPipe = new THREE.Mesh(exhaustPipeGeo, brushedAlumMat); leftPipe.position.set(-0.4, 0.3, 2.05);
const rightPipe = leftPipe.clone(); rightPipe.position.x = 0.4;
carGroup.add(leftPipe, rightPipe);

// 10. Glowing Xenon LED Headlights Array
const headlightGeo = new THREE.BoxGeometry(0.38, 0.08, 0.08);
const leftHeadlight = new THREE.Mesh(headlightGeo, new THREE.MeshBasicMaterial({ color: 0xd8ffff }));
leftHeadlight.position.set(-0.68, 0.46, -2.16);
const rightHeadlight = leftHeadlight.clone(); rightHeadlight.position.x = 0.68;
carGroup.add(leftHeadlight, rightHeadlight);

// 11. Custom High-Performance Multi-piece Wheels assemblies
const frontLeftWheelGroup = new THREE.Group();
const frontRightWheelGroup = frontLeftWheelGroup.clone();
const rearLeftWheelGroup = frontLeftWheelGroup.clone();
const rearRightWheelGroup = frontLeftWheelGroup.clone();

function assembleHyperWheel(targetGroup) {
  // Wide Radial Performance Tires
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.44, 28), tireRubberMat);
  tire.rotateZ(Math.PI / 2);
  targetGroup.add(tire);

  // Deep Concave Rims Face
  const rimCore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.46, 18), brushedAlumMat);
  rimCore.rotateZ(Math.PI / 2);
  targetGroup.add(rimCore);

  // Visible Racing Brake Calipers
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.16), crimsonBrakeMat);
  caliper.position.set(0.14, 0.14, 0.0);
  targetGroup.add(caliper);
}

assembleHyperWheel(frontLeftWheelGroup);
assembleHyperWheel(frontRightWheelGroup);
assembleHyperWheel(rearLeftWheelGroup);
assembleHyperWheel(rearRightWheelGroup);

frontLeftWheelGroup.position.set(-1.02, 0.42, -1.25);
frontRightWheelGroup.position.set(1.02, 0.42, -1.25);
rearLeftWheelGroup.position.set(-1.02, 0.42, 1.25);
rearRightWheelGroup.position.set(1.02, 0.42, 1.25);

carGroup.add(frontLeftWheelGroup, frontRightWheelGroup, rearLeftWheelGroup, rearRightWheelGroup);
carGroup.position.set(0, 0, 0);

// -------------------- VEHICLE KEY CONTROLS & CAMERA TOGGLE --------------------
const keys = {};
let cameraMode = "chase"; // Options: "chase" or "firstPerson"

window.addEventListener("keydown", (e) => { 
  const key = e.key.toLowerCase();
  keys[key] = true; 
  
  // Toggle camera mode instantly on "c" tap
  if (key === "c") {
    cameraMode = (cameraMode === "chase") ? "firstPerson" : "chase";
    if (camModeUI) {
      camModeUI.innerText = `CAMERA: ${cameraMode.toUpperCase()} (PRESS C)`;
    }
  }
});
window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });

// -------------------- PHYSICS STATE VARIABLES --------------------
let velocity = 0;         
let steeringAngle = 0;    
let carHeading = 0.0; 

const ACCEL_FORCE = 65.0; // Hypercar throttle curves
const BRAKE_FORCE = 85.0;    
const COAST_DRAG = 0.3;      
const AIR_DRAG = 0.0105;     
const MAX_STEER = 0.36;       
const STEER_SPEED = 0.08;    

// -------------------- MANUAL CAMERA MOUSE CONTROL STATE --------------------
let camRadius = 14;       
let camAlpha = 0;         
let camBeta = 0.32;         

let isDragging = false;
let previousMousePosition = { x: 0, y: 0 };
let lastCameraInteractionTime = 0; 
const RESET_DELAY_MS = 1500; 

window.addEventListener("mousedown", (e) => { if (e.target.id === "cesiumContainer" || e.target.tagName === "CANVAS") isDragging = true; });
window.addEventListener("mousemove", (e) => {
  if (!isDragging || cameraMode === "firstPerson") return; // Disable drag adjustments in first person
  lastCameraInteractionTime = performance.now();
  const deltaX = e.clientX - previousMousePosition.x;
  const deltaY = e.clientY - previousMousePosition.y;
  camAlpha -= deltaX * 0.005;
  camBeta = Math.max(0.02, Math.min(Math.PI / 2 - 0.05, camBeta + deltaY * 0.005));
  previousMousePosition = { x: e.clientX, y: e.clientY };
});
window.addEventListener("mouseup", () => { isDragging = false; });
window.addEventListener("wheel", (e) => {
  if (cameraMode === "firstPerson") return; // Disable zooming in first person
  lastCameraInteractionTime = performance.now();
  camRadius = Math.max(4, Math.min(70, camRadius + e.deltaY * 0.02));
});

// -------------------- INSTANT BACKGROUND HEIGHT SAMPLER (FIXED) --------------------
function asyncSnapToGround(lat, lon) {
  const position = Cesium.Cartesian3.fromDegrees(lon, lat);
  
  // Utilizes Cesium's internal threaded worker stack instead of blocking graphics queries
  viewer.scene.clampToHeightMostDetailed([position]).then((clampedPositions) => {
    if (clampedPositions && clampedPositions[0]) {
      const cartographic = Cesium.Cartographic.fromCartesian(clampedPositions[0]);
      if (cartographic && !isNaN(cartographic.height)) {
        // Linear path interpolation smooths terrain elevation transitions completely
        carElevation += (cartographic.height - carElevation) * 0.25;
      }
    }
  }).catch(() => { /* Graceful bypass if tileset isn't active */ });
}

// -------------------- LOCATION LOADER --------------------
async function loadCity(city) {
  try {
    const location = await geocodeCity(city);
    currentLat = location.lat;
    currentLon = location.lon;
    
    velocity = 0;
    steeringAngle = 0;
    carHeading = 0.0;
    
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(currentLon, currentLat, 200)
    });
    
    map.setView([currentLat, currentLon], map.getZoom());
  } catch (err) {
    console.error(`Geocoding failure: ${err}`);
  }
}

const loadBtn = document.getElementById("loadBtn");
const cityInput = document.getElementById("cityInput");
if (loadBtn && cityInput) {
  loadBtn.addEventListener("click", () => { const city = cityInput.value.trim(); if (city) loadCity(city); });
}

// Force initialization directly over the Golden Gate Toll Plaza coordinates
setTimeout(() => {
  viewer.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(currentLon, currentLat, 150)
  });
  map.setView([currentLat, currentLon], map.getZoom());
}, 1000);

// -------------------- CORE PHYSICS ENGINE TICK --------------------
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(0.025, clock.getDelta()); 

  // 1. DYNAMIC SPEED-SENSITIVE STEERING CONTROL
  const dynamicSteerLimit = MAX_STEER / (1.0 + Math.abs(velocity) * 0.032);
  if (keys["a"]) {
    steeringAngle = Math.min(dynamicSteerLimit, steeringAngle + STEER_SPEED);
  } else if (keys["d"]) {
    steeringAngle = Math.max(-dynamicSteerLimit, steeringAngle - STEER_SPEED);
  } else {
    steeringAngle += (0 - steeringAngle) * 0.22;
  }

  frontLeftWheelGroup.rotation.y = steeringAngle;
  frontRightWheelGroup.rotation.y = steeringAngle;

  // 2. POWER SIMULATION
  let engineForce = 0;
  if (keys["w"]) {
    engineForce = ACCEL_FORCE;
  } else if (keys["s"]) {
    engineForce = (velocity > 0.1) ? -BRAKE_FORCE : -ACCEL_FORCE / 1.5;
  }

  const dragResistance = AIR_DRAG * velocity * Math.abs(velocity);
  const frictionResistance = COAST_DRAG * velocity;
  const netAcceleration = engineForce - dragResistance - frictionResistance;
  velocity += netAcceleration * dt;

  // 3. UPDATE POSITION MATRIX
  carHeading += steeringAngle * velocity * 0.18 * dt;
  carGroup.rotation.y = carHeading;

  const distanceMoved = -velocity * dt; 
  const deltaX = distanceMoved * Math.sin(carHeading);
  const deltaZ = distanceMoved * Math.cos(carHeading);

  const metersPerDegreeLon = METERS_PER_DEGREE_LAT * Math.cos(currentLat * Math.PI / 180);
  
  currentLat -= (deltaZ / METERS_PER_DEGREE_LAT);
  currentLon += (deltaX / metersPerDegreeLon);

  // 4. TRIGGER ASYNC GROUND CLAMPING
  asyncSnapToGround(currentLat, currentLon);
  carGroup.position.y = 0.0;

  // 5. RAPID FOUR WHEEL SPIN ROTATION
  const wheelSpinAngle = (velocity * dt) / 0.42; 
  frontLeftWheelGroup.children[0].rotation.x -= wheelSpinAngle;
  frontRightWheelGroup.children[0].rotation.x -= wheelSpinAngle;
  rearLeftWheelGroup.children[0].rotation.x -= wheelSpinAngle;
  rearRightWheelGroup.children[0].rotation.x -= wheelSpinAngle;

  // 6. MINI-MAP AND SPEEDOMETER EXECUTIONS
  const kmh = Math.abs(Math.round(velocity * 3.6));
  speedNum.innerText = kmh;

  carMarker.setLatLng([currentLat, currentLon]);
  map.setView([currentLat, currentLon], map.getZoom());

  // 7. CAMERA MODE MATRIX COORDINATION
  let offsetX, offsetY, offsetZ;
  let targetLookAt = new THREE.Vector3(0, 0.5, 0);

  if (cameraMode === "firstPerson") {
    // Position the camera slightly forward and higher up inside the cockpit canopy
    offsetX = 0.0;
    offsetY = 0.95; 
    offsetZ = -0.3; // Placed forward in the cabin looking out over the hood

    camera.position.set(offsetX, offsetY, offsetZ);
    
    // Look ahead relative to where the car is facing
    const lookDistance = 10;
    const targetX = offsetX - lookDistance * Math.sin(carHeading);
    const targetZ = offsetZ - lookDistance * Math.cos(carHeading);
    camera.lookAt(new THREE.Vector3(targetX, offsetY, targetZ));
  } else {
    // Standard Chase Camera Calculations
    const currentTime = performance.now();
    if (!isDragging && (currentTime - lastCameraInteractionTime > RESET_DELAY_MS)) {
      const targetAlpha = carHeading;
      let diffAlpha = targetAlpha - camAlpha;
      diffAlpha = Math.atan2(Math.sin(diffAlpha), Math.cos(diffAlpha)); 
      camAlpha += diffAlpha * 0.08;
      camBeta += (0.32 - camBeta) * 0.08;
      camRadius += (14 - camRadius) * 0.08;
    }

    offsetX = camRadius * Math.sin(camAlpha) * Math.cos(camBeta);
    offsetY = camRadius * Math.sin(camBeta);
    offsetZ = camRadius * Math.cos(camAlpha) * Math.cos(camBeta);

    camera.position.set(offsetX, offsetY, offsetZ);
    camera.lookAt(targetLookAt);
  }

  // 8. BRIDGING SYSTEM MATRIX DIRECTLY TO PORT TARGETS (CESIUM CAMERA MATRICES)
  const carPositionECEF = Cesium.Cartesian3.fromDegrees(currentLon, currentLat, carElevation);
  const localFrameMatrix = Cesium.Transforms.eastNorthUpToFixedFrame(carPositionECEF);

  // Convert standard ThreeJS axis layout over to Cesium's local ENU coordinate space
  const relativeCamOffset = new Cesium.Cartesian3(offsetX, -offsetZ, offsetY); 
  const camPositionECEF = Cesium.Matrix4.multiplyByPoint(localFrameMatrix, relativeCamOffset, new Cesium.Cartesian3());

  let lookTargetECEF = new Cesium.Cartesian3();
  if (cameraMode === "firstPerson") {
    // Generate a Cesium looking vector target mirroring the WebGL viewport direction
    const lookDistanceCesium = 30.0; 
    const relativeLookTarget = new Cesium.Cartesian3(
      -lookDistanceCesium * Math.sin(carHeading),
      lookDistanceCesium * Math.cos(carHeading),
      offsetY
    );
    Cesium.Matrix4.multiplyByPoint(localFrameMatrix, relativeLookTarget, lookTargetECEF);
  } else {
    const relativeLookTarget = new Cesium.Cartesian3(0, 0, 0.5);
    Cesium.Matrix4.multiplyByPoint(localFrameMatrix, relativeLookTarget, lookTargetECEF);
  }

  viewer.camera.setView({
    destination: camPositionECEF,
    orientation: {
      direction: Cesium.Cartesian3.normalize(Cesium.Cartesian3.subtract(lookTargetECEF, camPositionECEF, new Cesium.Cartesian3()), new Cesium.Cartesian3()),
      up: Cesium.Cartesian3.normalize(carPositionECEF, new Cesium.Cartesian3()) 
    }
  });

  renderer.render(scene, camera);
}

animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});