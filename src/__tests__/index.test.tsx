jest.mock('react-native-nfc-manager');

import { MSG_ID, MIME_TYPE } from '../protocol/Protocol';
import { createNhs3100 } from '../index';

describe('react-native-nhs3100', () => {
  it('exports createNhs3100 that returns Nhs3100 instance', () => {
    const nhs3100 = createNhs3100();
    expect(nhs3100).toBeDefined();
    expect(typeof nhs3100.init).toBe('function');
    expect(typeof nhs3100.waitForTag).toBe('function');
    expect(typeof nhs3100.readTag).toBe('function');
  });

  it('Protocol MSG_ID and MIME_TYPE are defined', () => {
    expect(MIME_TYPE).toBe('n/p');
    expect(MSG_ID('GETCONFIG')).toBe(0x48);
  });
});
