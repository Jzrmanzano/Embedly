/* Learn the board: the Raspberry Pi 5. Its parts, what each one does to make the board run, and what happens between plugging in the power and
   seeing the desktop. A part's id is the name of its group in src/assets/boards/pi.glb. */

export interface PiPart { id: string; name: string; what: string; /** What it does to make the board run. */ role: string }
export const PI_PARTS: { title: string; note: string; parts: PiPart[] }[] = [
  {
    title: 'It cannot start without these', note: 'Six parts work together every time the Pi starts.', parts: [
      { id: 'power', name: 'USB-C power port', what: 'The socket for the power supply. Use a 5 V supply made for the Pi 5: 5 A is best.', role: 'All the electricity the board runs on comes in here. With a weaker 3 A supply the Pi still runs, but it gives its USB ports less power.' },
      { id: 'pmic', name: 'Power chip', what: 'A small chip between the power port and everything else.', role: 'Turns the 5 V that comes in into the lower voltages the other chips need, and switches them on in the right order.' },
      { id: 'soc', name: 'Processor', what: 'The BCM2712, under the metal lid: four 64-bit cores at 2.4 GHz, with the graphics on the same chip.', role: 'The brain. It runs the start-up program, then the operating system, then every program you open. It also draws the picture on the screen.' },
      { id: 'ram', name: 'Memory (RAM)', what: 'Fast memory, from 1 GB to 16 GB depending on the model you buy.', role: 'Holds whatever is running right now, starting with the operating system. It is wiped when the power goes off.' },
      { id: 'sd', name: 'microSD card slot', what: 'On the underside. Press “See underneath” to look at it.', role: 'The card holds the operating system and your files. The Pi has no built-in storage, so with no card, or another drive to start from, there is nothing to run.' },
      { id: 'rp1', name: 'I/O chip (RP1)', what: 'A chip that Raspberry Pi designed itself, beside the processor.', role: 'Looks after most of the connections: USB, Ethernet, the cameras and the 40 pins. Without it the processor could think but not talk to anything.' },
    ],
  },
  {
    title: 'You use it through these', note: 'The Pi runs without them, but you could not see it or tell it anything.', parts: [
      { id: 'hdmi', name: 'Micro HDMI ports', what: 'Two small HDMI sockets, for one or two screens. Use the one beside the power port first.', role: 'Carry the picture and the sound from the processor to your screen.' },
      { id: 'usb2', name: 'USB 2.0 ports', what: 'The two USB sockets with black insides.', role: 'The place for the keyboard and mouse. They do not need the faster ports.' },
      { id: 'usb3', name: 'USB 3.0 ports', what: 'The two USB sockets with blue insides.', role: 'For things that move a lot of data, such as a memory stick or an external drive.' },
      { id: 'ethernet', name: 'Ethernet port', what: 'A socket for a network cable, with two small lights that show the connection.', role: 'Connects the Pi to the internet by cable.' },
      { id: 'wifi', name: 'Wi-Fi and Bluetooth', what: 'The radio, under its own metal shield.', role: 'Connects the Pi to the internet without a cable, and to Bluetooth keyboards, mice and speakers.' },
      { id: 'button', name: 'Power button', what: 'A small button on the edge of the board, beside the status light.', role: 'Shuts the Pi down safely, and starts it again after that.' },
      { id: 'light', name: 'Status light', what: 'One tiny light that can be green or red.', role: 'Green means the Pi is on, and it flickers while the card is being read. Red means it has shut down but still has power.' },
    ],
  },
  {
    title: 'You build with these', note: 'This is where the Pi meets the parts from your workshop.', parts: [
      { id: 'gpio', name: '40 GPIO pins', what: 'Pins for LEDs, buttons, sensors and add-on boards, usually programmed in Python. They work at 3.3 V, like the ESP32’s: 5 V into one can damage the Pi.', role: 'Not needed to start. There are no analog inputs, so a knob or light sensor needs an extra chip, or an Arduino to read it.' },
      { id: 'camera', name: 'Camera and display sockets', what: 'Two sockets for flat ribbon cables.', role: 'Not needed to start. Each takes a Pi camera or a small screen.' },
      { id: 'pcie', name: 'PCIe socket', what: 'A ribbon socket for fast add-ons.', role: 'Not needed to start. With an adapter board it takes an SSD, which is much faster than a microSD card and can hold the operating system too.' },
      { id: 'uart', name: 'Debug socket', what: 'Three pins between the HDMI ports.', role: 'Shows the start-up messages as text on another computer, for finding out why a Pi will not start.' },
    ],
  },
  {
    title: 'It works better with these', note: 'All optional.', parts: [
      { id: 'fan', name: 'Fan socket', what: 'Four pins for a cooling fan.', role: 'The processor slows itself down when it gets too hot. A fan keeps it at full speed, and the Pi turns the fan as fast as it needs.' },
      { id: 'battery', name: 'Clock battery socket', what: 'Two pins for a small battery.', role: 'Keeps the clock going while the power is off. Without a battery the Pi gets the time from the internet.' },
      { id: 'poe', name: 'Power over Ethernet pins', what: 'Four pins behind the camera sockets.', role: 'With an add-on board, the Pi can take its power from the network cable instead of the USB-C port.' },
    ],
  },
];
export const PI_PART = Object.fromEntries(PI_PARTS.flatMap(g => g.parts).map(p => [p.id, p])) as Record<string, PiPart>;

export type Plug = 'card' | 'screen' | 'keys' | 'power';
/** The things to connect, in the best order: the power goes last. */
export const PI_PLUGS: { id: Plug; part: string; name: string; why: string }[] = [
  { id: 'card', part: 'sd', name: 'microSD card', why: 'With Raspberry Pi OS already written on it.' },
  { id: 'screen', part: 'hdmi', name: 'Screen', why: 'Into the micro HDMI port beside the power.' },
  { id: 'keys', part: 'usb2', name: 'Keyboard and mouse', why: 'Into the two USB 2.0 ports.' },
  { id: 'power', part: 'power', name: 'Power supply', why: 'Last, because the Pi starts as soon as it has power.' },
];

/** What happens after the power goes in. Simplified: on a real Pi it takes several seconds, and some of these overlap. */
export const PI_START: { part: string; title: string; text: string }[] = [
  { part: 'power', title: 'Power comes in', text: '5 V arrives through the USB-C port.' },
  { part: 'pmic', title: 'The power chip shares it out', text: 'Each chip gets the voltage it needs.' },
  { part: 'soc', title: 'The processor wakes up', text: 'It runs the bootloader, a small start-up program kept in a memory chip on the board.' },
  { part: 'sd', title: 'It looks for an operating system', text: 'The bootloader checks the microSD card.' },
  { part: 'ram', title: 'The system loads into memory', text: 'It is copied from the slow card into the fast RAM, and runs from there.' },
  { part: 'rp1', title: 'The ports come to life', text: 'The I/O chip gets USB, the network and the 40 pins working.' },
  { part: 'hdmi', title: 'The desktop appears', text: 'The processor draws it, and the HDMI port sends it to the screen.' },
];
export const CARD_STAGE = PI_START.findIndex(s => s.part === 'sd');
