/**
 * Version Model
 */

export interface Version {
  fwVersion: string;
  apiVersion: string;
}

export class VersionModel {
  private _version: Version;

  constructor() {
    this._version = {
      fwVersion: '',
      apiVersion: '',
    };
  }

  get version(): Version {
    return this._version;
  }

  set version(value: Version) {
    this._version = { ...value };
  }

  reset(version?: Version): void {
    this._version =
      version ||
      ({
        fwVersion: '',
        apiVersion: '',
      } as Version);
  }
}
