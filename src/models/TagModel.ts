/**
 * Tag Model
 */

export interface TagStatus {
  reader: 'Available' | 'NotAvailable';
  isWriteSupported: boolean;
  isAutoReadSupported: boolean;
}

export interface Tag {
  tagId: string;
  isNhsTag: boolean;
  tagVersion: number[];
  isTagConnected: boolean;
  status: TagStatus;
}

export class TagModel {
  private _tag: Tag;

  constructor() {
    this._tag = {
      tagId: '',
      isNhsTag: false,
      tagVersion: [0, 0],
      isTagConnected: false,
      status: {
        reader: 'NotAvailable',
        isWriteSupported: false,
        isAutoReadSupported: false,
      },
    };
  }

  get tag(): Tag {
    return this._tag;
  }

  get tagId(): string {
    return this._tag.tagId;
  }

  set tagId(value: string) {
    this._tag.tagId = value;
  }

  get isNhsTag(): boolean {
    return this._tag.isNhsTag;
  }

  set isNhsTag(value: boolean) {
    this._tag.isNhsTag = value;
  }

  get isTagConnected(): boolean {
    return this._tag.isTagConnected;
  }

  set isTagConnected(value: boolean) {
    this._tag.isTagConnected = value;
  }

  get status(): TagStatus {
    return this._tag.status;
  }

  set status(value: TagStatus) {
    this._tag.status = { ...value };
  }

  reset(): void {
    this._tag = {
      tagId: '',
      isNhsTag: false,
      tagVersion: [0, 0],
      isTagConnected: false,
      status: {
        reader: 'NotAvailable',
        isWriteSupported: false,
        isAutoReadSupported: false,
      },
    };
  }
}
