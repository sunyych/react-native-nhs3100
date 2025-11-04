/**
 * Temperature Data Model
 */

export interface Range {
  begin: number;
  end: number;
}

export interface DataIn {
  offset: number;
  data: number[];
}

export interface DataOut {
  rangeList: Range[];
  data: number[];
  numData: number;
}

export class TemperatureDataModel {
  private _dataIn: DataIn;
  private _dataOut: DataOut;
  private onDataChanged?: () => void;

  constructor() {
    this._dataIn = {
      offset: 0,
      data: [],
    };
    this._dataOut = {
      rangeList: [],
      data: [],
      numData: 0,
    };
  }

  get temperatureDataIn(): DataIn {
    return this._dataIn;
  }

  set temperatureDataIn(value: DataIn) {
    if (value.data.length !== 0) {
      this._dataIn = { ...value };
      this.updateDataOut();
      if (this.onDataChanged) {
        this.onDataChanged();
      }
    }
  }

  get temperatureData(): DataOut {
    return this._dataOut;
  }

  set temperatureData(value: DataOut) {
    this._dataOut = { ...value };
    if (this.onDataChanged) {
      this.onDataChanged();
    }
  }

  setOnDataChanged(callback: () => void): void {
    this.onDataChanged = callback;
  }

  private updateDataOut(): void {
    // Merge new data into existing data
    const newData = [...this._dataOut.data];
    const startIdx = this._dataIn.offset;
    const endIdx = startIdx + this._dataIn.data.length;

    // Extend array if needed
    if (endIdx > newData.length) {
      newData.length = endIdx;
    }

    // Copy new data
    for (let i = 0; i < this._dataIn.data.length; i++) {
      const value = this._dataIn.data[i];
      if (value !== undefined && value !== null) {
        newData[startIdx + i] = value;
      }
    }

    // Update range list
    const ranges = this.mergeRanges(this._dataOut.rangeList, {
      begin: startIdx,
      end: endIdx - 1,
    });

    this._dataOut = {
      rangeList: ranges,
      data: newData,
      numData: newData.filter((v) => v !== undefined && v !== null).length,
    };
  }

  private mergeRanges(existingRanges: Range[], newRange: Range): Range[] {
    const ranges = [...existingRanges, newRange].sort(
      (a, b) => a.begin - b.begin
    );
    const merged: Range[] = [];

    for (const range of ranges) {
      if (merged.length === 0) {
        merged.push(range);
      } else {
        const last = merged[merged.length - 1];
        if (last && range.begin <= last.end + 1) {
          last.end = Math.max(last.end, range.end);
        } else {
          merged.push(range);
        }
      }
    }

    return merged;
  }

  reset(dataIn?: DataIn, dataOut?: DataOut): void {
    this._dataIn =
      dataIn ||
      ({
        offset: 0,
        data: [],
      } as DataIn);
    this._dataOut =
      dataOut ||
      ({
        rangeList: [],
        data: [],
        numData: 0,
      } as DataOut);
  }
}
