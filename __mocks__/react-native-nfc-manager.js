/**
 * Jest mock for react-native-nfc-manager (avoids ESM/native in tests)
 */
const NfcTech = { Ndef: 'Ndef' };
const NfcEvents = {
  DiscoverTag: 'DiscoverTag',
  SessionClosed: 'SessionClosed',
};
const Ndef = {
  record: (tnf, type, id, payload) => ({ tnf, type, id, payload }),
};

const NfcManager = {
  start: jest.fn().mockResolvedValue(undefined),
  isSupported: jest.fn().mockResolvedValue(true),
  isEnabled: jest.fn().mockResolvedValue(true),
  setEventListener: jest.fn(),
  requestTechnology: jest.fn().mockResolvedValue(undefined),
  cancelTechnologyRequest: jest.fn().mockResolvedValue(undefined),
  getTag: jest.fn().mockResolvedValue(null),
  ndefHandler: {
    writeNdefMessage: jest.fn().mockResolvedValue(undefined),
  },
};

module.exports = NfcManager;
module.exports.NfcTech = NfcTech;
module.exports.NfcEvents = NfcEvents;
module.exports.Ndef = Ndef;
