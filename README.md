# TKN Mini Factory

With Node.js 22.12+ installed, run `npm ci` and then `npm run build` in the project folder. Open the generated `dist/index.html` directly in a WebGL 2 browser. The standalone file contains the geometry generator, renderer, controls and signs. Thai and Simplified Chinese use the available system fonts.

The factory is an illustrative three-storey model based on the supplied brief. Measurements, machine timing, levels and SCADA readings are simulated. There is no connection to live equipment.

## Explore

- The west T-junction uses Singapore-style markings. The yellow box has a single X. White stop bars and paired rows of white squares mark the signalised approaches and crossings. Trucks merge into the shared straight/right lane for the west exit. The reference drawings are [LTA SDRE Chapter 8](https://www.lta.gov.sg/content/dam/ltagov/industry_innovations/industry_matters/development_construction_resources/Street_Work_Proposals/Standards_and_Specifications/SDRE/SDRE14-8_RMS_1-14_March_2025.pdf) and [Singapore Road Traffic (Traffic Signs) Rules, rule 7](https://sso.agc.gov.sg/SL/RTA1961-R33). The compact diorama shortens approach lengths and arrow spacing. It is an illustration for the simulation and has no engineering approval for construction.

- **Logistics** opens an aerial timelapse at 07:54, just before the 08:00 departure. At 120× each simulated hour takes 30 seconds. Choose 60× or 240× for slower or faster playback. The clock, sun, dock shutters, EV trucks and junction signals stay together when paused or when seeking with the header clock.
- An EV container truck enters from the City on the hour. It reaches the warehouse at half past, unloads for ten simulated minutes and returns empty. Blue RM trucks carry raw materials in even hours and green PM trucks carry packaging materials in odd hours. A separate orange FG truck loads finished goods and leaves for the Cargo Port at 00:00, 08:00 and 16:00. Both destinations use the signed west exit and are off site.
- Select **RM**, **PM** or **FG** to jump to the next transfer. Choose **Follow truck** for a moving close-up, or select a truck marker to follow that vehicle. Choose **Logistics** again for the wide shot. **3D View** restores the cutaway and department controls.

- Select **Estate** for a wider view of the five neighboring factories, their tree-lined yards and two ponds. Click the **TKN Mini Factory** marker or **3D View** to return to the factory. The surrounding buildings are scenery. Department, mixer, hierarchy and separated-floor views hide the estate to keep the interior visible.

- Outside Logistics, lighting follows the device clock, with simulated sunrise around 06:00 and sunset around 18:00 throughout the year. Inside lights, streetlamps and headlights brighten as daylight fades. The local lighting clock keeps running when you pause production.
- Open the clock in the header to preview **Dawn**, **Day**, **Dusk** or **Night**, or use the slider to choose a minute. The preview holds that time until you select **Local time** or reload.

- The four-lane city road joins the west (left) side of the perimeter road at a T-junction. Follow the outer lane to see cars arrive from the city, circle the site and return. Both roads use left-hand traffic, with two lanes in each direction. Use **L1** and **Top View** for an overhead view of the junction and the crossing at reception. The production play/pause button also controls traffic.
- In **3D View**, green **City** and blue **Cargo Port** signs mark the approach to the turn and the west road. Both destinations are off site and share this exit. The boards switch languages with the interface.
- The T-junction alternates between perimeter and city traffic every 20 seconds. Vehicles brake before the white lines and move off on green. Brief all-red phases allow traffic already in the junction to clear. Use **L1** and **Top View** to see each signal from above. The production pause button freezes both the lights and vehicles.
- **Full Factory** shows the assembled building. **L1** isolates production, the warehouse, engineering and reception. From left to right, **L2** contains Procurement, the shared Meeting Room, Finance & Accounting and IT. Each room occupies 9 × 8.5 m. **L3** shows the executive offices and command bridge.
- Select **Meeting Room** or press **9** to see the ten seats. Use **Top View** to see the seating arrangement, or **Mezzanine** to return to the four rooms. The meeting room is shared by the existing eight departments.
- Use the top-right controls to show the reporting lines, separate the floors, pause or resume production, and toggle floating labels. In **Top View**, the upper floors move north so the plans remain visible.
- **EN**, **TH** and **ZH-CN** switch the interface and signs. The browser remembers the language when local storage is available.
- Click a department, its label, or its sidebar row to focus on its floor. Keys **1–8** select the departments in sidebar order. Select any job title to highlight its reporting path. Operators and General Staff report through the Team Leader.
- **Org Chart** lets you compare all eight teams. Choose a manager, then use the arrow beside the department name to visit.
- Marketing & Procurement reports to the CMO, Finance & Accounting to the CFO, and IT to the CTO. The Director oversees Warehouse, Packing Machines, Mixing, Engineering and Human Resources. In the hierarchy overlay, select an executive to highlight their direct reports.
- Left-drag to orbit, right-drag to pan, and scroll to zoom. On touchscreens use one finger to orbit or two to pan and pinch. **Home** resets the camera. **Escape** closes a dialog or returns to the overview.
- Reduced-motion mode starts the simulation paused and makes camera changes immediate.

## Production

Select **Mixing (SCADA) → SCADA Control Room** or click the console in the focused Mixing view to see the full interior image. Press **Escape** to return. The video wall and four monitors use static details from the same image, embedded in the offline build.

Select **Mixing (SCADA) → Inspect mixer · 6,000 L** for a close-up of the design shared by T01–T04. Drag to orbit, scroll to zoom and switch between **Exterior** and **Agitator**. The second view shows the rotating anchor and two four-blade turbines inside a translucent vessel outline. The production control pauses the whole simulation. Use the **Mixing (SCADA)** back arrow or **Escape** to return to the room.

The nominal working capacity is 6,000 L per vessel. The 1.80 m shell diameter excludes the jacket. Its 2.50 m cylindrical section starts 1.15 m above the floor. The motor vent ribs reach 4.807 m. This is an illustrative model. Fabrication, loads, working pressure and thermal duty have not been validated.

Select **Packing Machines** or press **2** to isolate the animated packing line. Follow the suspended signs from **01 Filling** through **02 Packing**, **03 Sealing** and **04 Cartoning** to **05 Robotic Palletizer**. The yellow arm picks up each taped case from the front conveyor and builds three layers of four on a wooden pallet. The completed pallet rolls to the striped dispatch bay. Purified water and functional drinks alternate with each pallet. The production button pauses the whole line.

Click either small date coder or either filler conveyor in the packing view to inspect it. The **3D View** menu also offers close-ups of the [filler infeed and outfeed](blender/Filler.png) and [carton date coder](blender/CartonCoder.png). DC 01 marks each pair of empty bottles on the twin-lane infeed. The separate outfeed carries filled bottles to the packer. DC 02 marks each taped case on the rollers before palletizing. Both coders use the local date when the app opens. The green lamp flashes amber during printing.

Click a machine or **Beverage Packing Line** to see the [original packing line reference](TKN%20mini%20Factory%20Packing%20Line.jpeg), embedded in the offline app. The 3D hall is scaled to the department footprint. Press **Escape** to close the image, then **Escape** again to restore the factory.

The remote SCADA displays and tank gauges share one simulation clock with the agitators, forklift, conveyor and server lights. The green warehouse aisle has separate racks for raw materials (RM), packaging materials (PM) and finished goods (FG).

## Development

### Blender assets

Press **6** for Human Resources. Click the reception area for the [lounge view](blender/Reception.png) or select **Front desk** under **3D View**. The thumbnail opens the [entrance render](blender/Welcome.png). Press **Escape** to return to HR.

The [editable reception](blender/TKN-Reception.blend) contains the counter, host, seating, planting and feature wall. Save any manual changes in a separate copy before regenerating the scene. Run `blender -b --factory-startup --python-exit-code 1 -P blender/reception.py` to rebuild the Blender scene and `src/reception.bin`, then `blender -b blender/TKN-Reception.blend -P blender/preview.py -- Reception Welcome` to refresh both renders. Rebuild the web app with `npm run build`.

Open [TKN Production](blender/TKN-Production.blend) in Blender 5.2 to inspect the SCADA workstations, pipework, pump skids and five machine assemblies. The screen artwork is packed into the file. The studio collection supplies the static surrounding hall and sample stock. The browser supplies the animated products, machine timing, robot poses and interactive controls. Pipe routes are illustrative and intended for visualization.

In the app press **2** for Packing Machines or **3** for Mixing. The **3D View** selector below the reference photo focuses on individual machines, the control room, process piping or transfer pumps. **Escape** returns to the department overview. The photo buttons still open the original references.

The [production generator](blender/production.py) creates both the editable scene and the indexed mesh file used in the app. From the project root, run `blender -b --factory-startup --python-exit-code 1 -P blender/production.py` followed by `npm run build`. Regeneration replaces the generated scene and binary, so keep any manual Blender edits in a separate copy. To render [SCADA](blender/SCADA.png), [Packing](blender/Packing.png) and [Piping](blender/Piping.png), run `blender -b blender/TKN-Production.blend -P blender/preview.py`.

Open [the editable mixer](mixer/MixingTank_6000L.blend) in Blender 5.2 or run [the standalone generator](mixer/MixingTank_6000L.py) in the Blender Text Editor. The generator targets Blender 4.x and newer, and was tested with Blender 5.2. It creates a new metric scene by default. Edit the constants at the top before running. Keep `CLEAR_SCENE = False` to preserve the active scene. Hide collections 01 and 02 for an internal view, or isolate collection 03 for the drive and rotor. The [exterior](mixer/Exterior.png) and [isolated agitator](mixer/Agitator.png) were rendered in Cycles.

To regenerate the saved model and indexed browser geometry, run `blender -b --factory-startup --python-exit-code 1 -P mixer/prepare_assets.py -- --renders` from the project root. Omit `-- --renders` to skip rendering. This replaces the generated files. The web version shares the mesh across the four units, uses a real-time metal shader and shows small hardware in the inspection view. Run the web build after regenerating.

### Web application

Use Node.js 22.12+ and npm. Run `npm ci`, then `npm run dev`. Run `npm test` for geometry, translation and motion checks. Run `npm run build` to regenerate the standalone app and `npm run preview` to serve it locally.

- `src/lighting.js` calculates the sun position and lighting levels for the 24-hour cycle.
- `src/departments.js` defines the floor layout.
- `src/model.js` builds and animates the Three.js objects.
- `src/road.js` defines the perimeter road, city approach, lane markings and traffic routes.
- `src/traffic.js` controls the junction signals, braking and acceleration.
- `src/view.jsx` manages the React Three Fiber canvas, visibility, projection and camera.
- `src/main.js`, `src/style.css` and `src/i18n.js` implement the interface and translations.
