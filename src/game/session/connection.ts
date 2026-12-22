import { type RoomNet } from '../../net';

// The connection to the rooms, set once at the start of the page (src/game/start.tsx)
export let net: RoomNet;
export const setNet = (connection: RoomNet) => {
  net = connection;
};

export const netKind = () => (net.mode === 'local' ? 'local' : net.emu ? 'emu' : 'fb');
