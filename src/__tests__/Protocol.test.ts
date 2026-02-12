/**
 * Unit tests for Protocol (command IDs)
 */

import { MSG_ID, MIME_TYPE } from '../protocol/Protocol';

describe('Protocol', () => {
  describe('MIME_TYPE', () => {
    it('should be n/p', () => {
      expect(MIME_TYPE).toBe('n/p');
    });
  });

  describe('MSG_ID', () => {
    describe('default commands', () => {
      it('GETRESPONSE', () => expect(MSG_ID('GETRESPONSE')).toBe(0x01));
      it('GETVERSION', () => expect(MSG_ID('GETVERSION')).toBe(0x02));
      it('RESET', () => expect(MSG_ID('RESET')).toBe(0x03));
      it('READREGISTER', () => expect(MSG_ID('READREGISTER')).toBe(0x04));
      it('WRITEREGISTER', () => expect(MSG_ID('WRITEREGISTER')).toBe(0x05));
      it('READMEMORY', () => expect(MSG_ID('READMEMORY')).toBe(0x06));
      it('WRITEMEMORY', () => expect(MSG_ID('WRITEMEMORY')).toBe(0x07));
      it('PREPAREDEBUG', () => expect(MSG_ID('PREPAREDEBUG')).toBe(0x08));
      it('GETUID', () => expect(MSG_ID('GETUID')).toBe(0x09));
      it('GETNFCUID', () => expect(MSG_ID('GETNFCUID')).toBe(0x0a));
      it('GETDIAGDATA', () => expect(MSG_ID('GETDIAGDATA')).toBe(0x3e));
    });

    describe('TLogger commands', () => {
      it('GETMEASUREMENTS', () => expect(MSG_ID('GETMEASUREMENTS')).toBe(0x46));
      it('GETCONFIG', () => expect(MSG_ID('GETCONFIG')).toBe(0x48));
      it('SETCONFIG', () => expect(MSG_ID('SETCONFIG')).toBe(0x49));
      it('MEASURETEMPERATURE', () =>
        expect(MSG_ID('MEASURETEMPERATURE')).toBe(0x50));
      it('START', () => expect(MSG_ID('START')).toBe(0x5a));
      it('GETEVENTS', () => expect(MSG_ID('GETEVENTS')).toBe(0x5b));
      it('GETPERIODICDATA', () => expect(MSG_ID('GETPERIODICDATA')).toBe(0x5e));
    });

    describe('acceleration commands', () => {
      it('GETACCELCONFIG', () => expect(MSG_ID('GETACCELCONFIG')).toBe(0x5c));
      it('SETACCELCONFIG', () => expect(MSG_ID('SETACCELCONFIG')).toBe(0x5d));
    });

    describe('humidity commands', () => {
      it('GETHUMIDITYCONFIG', () =>
        expect(MSG_ID('GETHUMIDITYCONFIG')).toBe(0x5f));
      it('SETHUMIDITYCONFIG', () =>
        expect(MSG_ID('SETHUMIDITYCONFIG')).toBe(0x60));
    });

    describe('unknown command', () => {
      it('returns 0 for unknown command name', () => {
        expect(MSG_ID('UNKNOWN')).toBe(0);
        expect(MSG_ID('')).toBe(0);
      });
    });
  });
});
