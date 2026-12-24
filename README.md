# TKN Beverage Factory

The ground-floor departments cover 1,431 m² (54 × 26.5 m), up 50% from 954 m². The upper offices retain their original dimensions. The two new 9 m bays provide space for cleaning equipment, pallet staging, engineering and HR.

Open **Mixing (SCADA) → Clean-in-Place (CIP)** to isolate the cleaning skid. Orbit to inspect the four solution tanks, instrumented buffer, duplex dosing pumps, plate heater, spray ball, basket strainer, drain and PLC. Colored markers identify supply (blue), recovery (green) and chemical dosing (purple). The fifth vessel is modeled as a buffer because its duty is unspecified in the skid reference. Select **Overview** to return to the mixers. This illustrative loop has its own cutaway process vessel and simulated instrumentation.

Use **View** in Mixing to inspect tank levels, the supply pump and heater, dosing pumps, rotary spray head, filter and return pump, or control panel. Pause production to freeze the mechanisms. Speeds, strokes, liquid levels and gauge readings are illustrative. The inspection windows expose the impellers while the casings remain fixed.

The editable [Blender assembly](blender/TKN-CIP.blend) and [preview](blender/CIP.png) come from `blender/cip.py`. Run `blender -b --factory-startup --python-exit-code 1 -P blender/cip.py -P blender/preview.py -- CIP` from the project root with Blender 5.2 to rebuild them, `src/cip.bin` and `src/cip-motion.json`. Rebuild the mixer assembly with `blender/spray.py` before rebuilding the combined model with `blender/drain.py`.

With Node.js 22.12+ installed, run `npm ci` and then `npm run build` in the project folder. Open the generated `dist/index.html` directly in a WebGL 2 browser. The standalone file contains the geometry generator, renderer, controls and signs. Thai and Simplified Chinese use the available system fonts.

The factory is an illustrative three-storey model based on the supplied brief. Measurements, machine timing, levels and SCADA readings are simulated. There is no connection to live equipment.

## Explore

- In **Mixing (SCADA)**, select **CIP drain to wastewater** or choose **CIP drain route** in the View list. Follow the orange pipe from the pump over the road to XV-101 and the treatment inlet. Use the close-up buttons to inspect each point. Select the Mixing back arrow or press Escape to return.
- **Wastewater treatment → Road pipe rack** shows the east crossing. **CIP drain route** follows the orange line from the Mixing sump through the lift pump and overhead header to the treatment inlet. The moving bands indicate flow direction and pause with production. **CIP drain pump** shows the connection at the skid.
- **Wastewater treatment → CIP drain valve** focuses on XV-101 on the treatment side of the crossing. Use the button below the view list to switch between [open](blender/ValveOpen.png) and [closed](blender/ValveClosed.png). Closing hides the animated drain flow. The switch operates only the visualization.
- The [parametric valve](blender/drain_valve.py) scales the body, actuator, stud circle and indicator from the pipe radius. Set the valve elevation, pipe radius and bolt count in [the assembly generator](blender/drain.py). In Blender, frames 1–30 show OPEN and 31–60 show CLOSED. To regenerate the scene, web mesh and both images, run `blender -b --factory-startup --python-exit-code 1 -P blender/drain.py -P blender/preview.py -- ValveOpen ValveClosed` followed by `npm run build`.
- The [Blender pipe rack scene](blender/TKN-Drain.blend) includes T01-T04, the CIP skid and treatment assemblies plus a simplified road for context. Use the SkidConnections camera for the mixer bay and DrainRoute for the crossing. Regenerate the mixer and CIP first, then the spray distribution and wastewater scenes. Finally, run `blender -b --factory-startup --python-exit-code 1 -P blender/drain.py -P blender/preview.py -- PipeRack` and `npm run build`. The route, supports and pump are illustrative and have no engineering approval.

- **Wastewater treatment** opens the isolated treatment skid on a white background. The square 18 m slab sits in the existing 24 by 18 m lot across the east perimeter road. **Reference image** displays the supplied illustration. Choose **CIP inlet connection** to see the skid connected to the road piping. Select it in the sidebar, click the model or use the **Estate** marker. The five inspection views cover the inlet and flotation unit, cutaway reactor, aeration basin, clarifier and sludge press. Production playback controls the scraper and diffuser animation. **Estate** shows the surrounding site and **Home** returns to the factory.
- Choose **Wastewater treatment → Process valves** to inspect or switch the [feed](blender/XV-201.png), [return](blender/XV-202.png), [air](blender/XV-203.png), [press feed](blender/XV-204.png) and [outlet](blender/XV-205.png) valves independently. The switches update the position indicators only. The model does not simulate process hydraulics or control real equipment.
- Each `valve=(tag, segment, elevation)` in [wastewater.py](blender/wastewater.py) selects a vertical pipe segment by its zero-based index. The [valve generator](blender/drain_valve.py) sizes each assembly from its pipe radius. Regenerate the assets after edits so the viewer receives the new camera coordinates in `src/plant-valves.json`. The Blender timeline shows all five valves open at frame 1 and closed at frame 31. Append `XV-201 XV-202 XV-203 XV-204 XV-205 XV-203-Closed` after `-- Wastewater` in the command below to render the close-ups.
- **CIP inlet connection** in the treatment menu and Mixing drain views shows the tee and bolted flange on the west feed riser. The skid includes the receiving socket. The pipe rack ends at the same point (44.69, 1.76, 8.24 metres in viewer coordinates). The combined Blender scene has a TreatmentInlet camera. See [treatment details](blender/treatment_detail.py) for the basin sections, diffuser plumes, reactor and clarifier.
- Select **Wastewater treatment → Inlet screen and mixer** for a [close-up](blender/InletMixer.png) of the screen, wet well, four-blade propeller and chemical dosing equipment. The propeller rotates with the simulation.
- The [editable Blender plant](blender/TKN-Wastewater.blend) and [render](blender/Wastewater.png) are illustrative. Rebuild them and the interactive asset with `blender -b --factory-startup --python-exit-code 1 -P blender/wastewater.py -P blender/preview.py -- Wastewater InletMixer`, then run `npm run build`.

- The west T-junction uses Singapore-style markings. The yellow box has a single X. White stop bars and paired rows of white squares mark the signalised approaches and crossings. Trucks merge into the shared straight/right lane for the west exit. The reference drawings are [LTA SDRE Chapter 8](https://www.lta.gov.sg/content/dam/ltagov/industry_innovations/industry_matters/development_construction_resources/Street_Work_Proposals/Standards_and_Specifications/SDRE/SDRE14-8_RMS_1-14_March_2025.pdf) and [Singapore Road Traffic (Traffic Signs) Rules, rule 7](https://sso.agc.gov.sg/SL/RTA1961-R33). The compact diorama shortens approach lengths and arrow spacing. It is an illustration for the simulation and has no engineering approval for construction.

- **Logistics** opens an aerial timelapse at 07:54, just before the 08:00 departure. At 120× each simulated hour takes 30 seconds. Choose 60× or 240× for slower or faster playback. The clock, sun, dock shutters, EV trucks and junction signals stay together when paused or when seeking with the header clock.
- An EV container truck enters from the City on the hour. It reaches the warehouse at half past, unloads for ten simulated minutes and returns empty. Blue RM trucks carry raw materials in even hours and green PM trucks carry packaging materials in odd hours. A separate orange FG truck loads finished goods and leaves for the Cargo Port at 00:00, 08:00 and 16:00. Both destinations use the signed west exit and are off site.
- Select **RM**, **PM** or **FG** to jump to the next transfer. Choose **Follow truck** for a moving close-up, or select a truck marker to follow that vehicle. Choose **Logistics** again for the wide shot. **3D View** restores the cutaway and department controls.

- Select **Estate** for a wider view of the five neighboring factories, their tree-lined yards and two ponds. Click the **TKN Beverage Factory** marker or **3D View** to return to the factory. The surrounding buildings are scenery. Department, mixer, hierarchy and separated-floor views hide the estate to keep the interior visible.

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

Select **Mixing (SCADA) → Inspect mixer · 6,000 L** for a close-up of the design shared by T01–T04. Drag to orbit, scroll to zoom and select **Exterior**, **Agitator** or **Spray balls**. The second view shows the rotating anchor and two four-blade turbines inside a translucent vessel outline. The production control pauses the whole simulation. Use the **Mixing (SCADA)** back arrow or **Escape** to return to the room.

The nominal working capacity is 6,000 L per vessel. The 1.80 m shell diameter excludes the jacket. Its 2.50 m cylindrical section starts 1.15 m above the floor. The motor vent ribs reach 4.807 m. This is an illustrative model. Fabrication, loads, working pressure and thermal duty have not been validated.

Select **Packing Machines** or press **2** to isolate the animated packing line. Follow the suspended signs from **01 Filling** through **02 Packing**, **03 Sealing** and **04 Cartoning** to **05 Robotic Palletizer**. The yellow arm picks up each taped case from the front conveyor and builds three layers of four on a wooden pallet. The completed pallet rolls to the striped dispatch bay. Purified water and functional drinks alternate with each pallet. The production button pauses the whole line.

Click either small date coder or either filler conveyor in the packing view to inspect it. The **3D View** menu also offers close-ups of the [filler infeed and outfeed](blender/Filler.png) and [carton date coder](blender/CartonCoder.png). DC 01 marks each pair of empty bottles on the twin-lane infeed. The separate outfeed carries filled bottles to the packer. DC 02 marks each taped case on the rollers before palletizing. Both coders use the local date when the app opens. The green lamp flashes amber during printing.

Choose **Packing Machines** for the animated Blender equipment. Click a machine for its 3D close-up and press **Escape** to step back. **Beverage Packing Line** opens the [reference photo](Packing%20Machines.jpeg) with five clickable stations.

The remote SCADA displays and tank gauges share one simulation clock with the agitators, forklift, conveyor and server lights. The green warehouse aisle has separate racks for raw materials (RM), packaging materials (PM) and finished goods (FG).

## Development

### Blender assets

Press **6** for Human Resources. Click the reception area for the [lounge view](blender/Reception.png) or select **Front desk** under **3D View**. The thumbnail opens the [entrance render](blender/Welcome.png). Press **Escape** to return to HR.

The [editable reception](blender/TKN-Reception.blend) contains the counter, host, seating, planting and feature wall. Save any manual changes in a separate copy before regenerating the scene. Run `blender -b --factory-startup --python-exit-code 1 -P blender/reception.py` to rebuild the Blender scene and `src/reception.bin`, then `blender -b blender/TKN-Reception.blend -P blender/preview.py -- Reception Welcome` to refresh both renders. Rebuild the web app with `npm run build`.

Open [TKN Production](blender/TKN-Production.blend) in Blender 5.2 to inspect the SCADA workstations, pipework, pump skids and five machine assemblies. The screen artwork is packed into the file. The studio collection supplies the static surrounding hall and sample stock. The browser supplies the animated products, machine timing, robot poses and interactive controls. Pipe routes are illustrative and intended for visualization.

In the app press **2** for Packing Machines or **3** for Mixing. The **3D View** selector below the reference photo focuses on individual machines, the control room, process piping or transfer pumps. **Escape** returns to the department overview. The photo buttons still open the original references.

The [production generator](blender/production.py) creates both the editable scene and the indexed mesh file used in the app. From the project root, run `blender -b --factory-startup --python-exit-code 1 -P blender/production.py` followed by `npm run build`. Regeneration replaces the generated scene and binary, so keep any manual Blender edits in a separate copy. To render [SCADA](blender/SCADA.png), [Packing](blender/Packing.png) and [Piping](blender/Piping.png), run `blender -b blender/TKN-Production.blend -P blender/preview.py`.

**Mixing (SCADA) → CIP spray supply** shows the [four branches](blender/SpraySupply.png) from the post-heater header. Each mixer valve feeds [two stationary spray balls](blender/SprayBalls.png) in collection 08. The jets illustrate the spray directions. Cleaning coverage and flow rates have not been validated.

Rebuild the [Blender distribution assembly](blender/TKN-Mixer-CIP.blend) and `src/spray.bin` after generating both the mixer and CIP models. Run `blender -b --factory-startup --python-exit-code 1 -P blender/spray.py -P blender/preview.py -- SprayBalls SpraySupply` followed by `npm run build`.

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
