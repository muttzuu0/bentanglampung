#!/usr/bin/env python3
import sys
import json
import math
import xlrd

def main():
    if len(sys.argv) < 2:
        print(json.dumps({"error": "Missing file path"}), file=sys.stderr)
        sys.exit(1)

    file_path = sys.argv[1]
    try:
        wb = xlrd.open_workbook(file_path)
        sheet_names = wb.sheet_names()
        sheet_name = sheet_names[0]
        sheet = wb.sheet_by_name(sheet_name)
        
        headers = []
        if sheet.nrows > 0:
            headers = [str(sheet.cell_value(0, c)).strip() for c in range(sheet.ncols)]

        rows = []
        for r in range(1, sheet.nrows):
            vals = []
            for c in range(sheet.ncols):
                val = sheet.cell_value(r, c)
                if isinstance(val, float):
                    if not math.isfinite(val):
                        vals.append(None)
                    elif val.is_integer():
                        vals.append(int(val))
                    else:
                        vals.append(val)
                else:
                    vals.append(val)
            rows.append({
                "sheet_name": sheet_name,
                "sheet_row_index": r + 1, # 1-based Excel row number
                "values": vals
            })

        output = {
            "sheet_name": sheet_name,
            "header_present": True,
            "header_row_index": 1,
            "headers": headers,
            "total_physical_rows": sheet.nrows,
            "data_start_row": 2,
            "data_row_count": len(rows),
            "column_count": sheet.ncols,
            "rows": rows
        }

        print(json.dumps(output))
    except Exception as e:
        print(json.dumps({"error": str(e)}), file=sys.stderr)
        sys.exit(1)

if __name__ == '__main__':
    main()
