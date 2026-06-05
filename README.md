# EarthDrive 3D

A real-time driving simulator built with CesiumJS, Three.js, and Leaflet that lets you drive a custom vehicle anywhere on Earth using streamed photorealistic 3D terrain and city data.

**Live Demo:** earthdrive.surge.sh

## Features

* Drive anywhere on Earth
* Search and load any city instantly
* Google Photorealistic 3D Tiles integration
* Real-world terrain and building data
* Custom Three.js vehicle model
* First-person and chase camera modes
* Speed-sensitive steering and vehicle physics
* Live minimap powered by OpenStreetMap
* Automatic terrain height sampling
* High-performance rendering pipeline

---

## Live Demo

Try the project online:

**earthdrive.surge.sh**

No installation required.

---

## Controls

| Key         | Action              |
| ----------- | ------------------- |
| W           | Accelerate          |
| S           | Brake / Reverse     |
| A           | Steer Left          |
| D           | Steer Right         |
| C           | Toggle Camera Mode  |
| Mouse Drag  | Rotate Chase Camera |
| Mouse Wheel | Zoom Camera         |

---

## Tech Stack

### CesiumJS

Used for:

* Globe rendering
* Geographic coordinate systems
* Terrain sampling
* Camera synchronization
* Streaming photorealistic 3D tiles

### Three.js

Used for:

* Vehicle rendering
* Lighting and materials
* Camera systems
* Physics visualization
* Real-time animation

### Leaflet

Used for:

* Minimap rendering
* Vehicle position tracking
* OpenStreetMap integration

---

## Installation

### Clone the Repository

```bash
git clone https://github.com/yourusername/earthdrive-3d.git

cd earthdrive-3d
```

### Install Dependencies

```bash
npm install
```

### Configure Cesium Ion

Create a `.env` file:

```env
VITE_CIAT=YOUR_CESIUM_ION_ACCESS_TOKEN
```

Get an access token from Cesium Ion.

### Run the Project

```bash
npm run dev
```

Open:

```text
http://localhost:5173
```

---

## How It Works

The vehicle is tracked using real-world geographic coordinates:

```javascript
latitude
longitude
elevation
```

Each frame:

1. Vehicle physics updates velocity and steering.
2. Geographic position is updated.
3. Terrain height is sampled asynchronously.
4. Cesium converts coordinates into Earth-space.
5. Three.js renders the vehicle.
6. The camera synchronizes with the globe.

This allows seamless driving across continents while maintaining accurate positioning on a full-scale Earth model.

---

## Camera Modes

### Chase Camera

* Third-person follow camera
* Orbit controls with mouse input
* Automatic recentering behind the vehicle
* Adjustable zoom

### First-Person Camera

* Driver-seat perspective
* Direct forward visibility
* Designed for immersive exploration

---

## Example Destinations

Try loading:

* San Francisco
* New York
* Tokyo
* London
* Paris
* Dubai
* Singapore
* Sydney
* Cape Town
* Rio de Janeiro

Or any city supported by the geocoder.

---

## Known Limitations

* No collision detection
* Vehicles will climb buildings and trees
* Road-following is not implemented
* Terrain artifacts may occur in some dense urban areas
* Elevation updates depend on streamed tile availability

---

## License

MIT License

---

## Acknowledgements

* CesiumJS
* Three.js
* Leaflet
* OpenStreetMap
* Google Photorealistic 3D Tiles

---

## Contributing

Contributions are highly encouraged and genuinely appreciated.

EarthDrive is an ambitious project that combines globe-scale rendering, real-world geospatial data, vehicle physics, and browser-based 3D graphics. There is still a huge amount of room for improvement, and community contributions play a major role in helping the project grow.

Whether you're interested in:

* Physics improvements
* Vehicle models and graphics
* Camera systems
* Terrain handling
* Performance optimization
* UI/UX enhancements
* Bug fixes
* Documentation
* Multiplayer systems
* Traffic and AI
* Weather systems
* New gameplay features

your help is valuable.

Even small contributions can have a significant impact. If you find a bug, have an idea for a feature, improve performance, or simply make the codebase easier to maintain, your contribution helps move the project forward.

### Ways to Help

1. Fork the repository.
2. Create a feature branch.
3. Make your changes.
4. Submit a pull request.

Bug reports, feature requests, code reviews, and documentation improvements are all welcome.

### Why Contributions Matter

EarthDrive aims to make the entire planet explorable from ground level in a web browser. Building and maintaining something at that scale is a large undertaking, and community involvement is one of the most important factors in making the project better over time.

If you enjoy the project, consider:

* Starring the repository
* Opening issues
* Suggesting features
* Submitting pull requests
* Sharing the project with others

Every contribution helps improve EarthDrive for everyone.

---

EarthDrive combines globe-scale geospatial rendering with real-time vehicle simulation, allowing users to drive across the entire planet in a browser.

**Play now at earthdrive.surge.sh**