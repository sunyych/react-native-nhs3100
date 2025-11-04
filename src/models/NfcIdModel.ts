/**
 * NFC ID Model
 */

export class NfcIdModel {
  private _nfcId: Uint8Array;

  constructor() {
    this._nfcId = new Uint8Array(0);
  }

  get nfcId(): Uint8Array {
    return this._nfcId;
  }

  set nfcId(value: Uint8Array) {
    this._nfcId = new Uint8Array(value);
  }

  reset(nfcId?: Uint8Array): void {
    this._nfcId = nfcId ? new Uint8Array(nfcId) : new Uint8Array(0);
  }
}
