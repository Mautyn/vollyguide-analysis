"""Local CUDA Driver API probe. No toolkit or model download required."""
import ctypes as c
import json
import os
import sys


def load_driver():
    if sys.platform == "win32":
        return c.WinDLL("nvcuda.dll", winmode=0x800)  # System32 only
    return c.CDLL("libcuda.so.1")


def probe(load=load_driver):
    report = {"threads": os.cpu_count(), "devices": [], "error": None}
    try:
        driver = load()
    except OSError:
        report["error"] = "Brak sterownika NVIDIA CUDA."
        return report

    def call(name, *args):
        code = getattr(driver, name)(*args)
        if code:
            raise RuntimeError(f"{name} (CUDA {code})")

    try:
        call("cuInit", 0)
        count = c.c_int()
        call("cuDeviceGetCount", c.byref(count))
        for index in range(count.value):
            device = c.c_int()
            name = c.create_string_buffer(256)
            memory = c.c_size_t()
            call("cuDeviceGet", c.byref(device), index)
            call("cuDeviceGetName", name, len(name), device)
            call("cuDeviceTotalMem_v2", c.byref(memory), device)
            report["devices"].append({
                "name": name.value.decode(errors="replace"),
                "mib": memory.value // 2**20,
            })
    except (AttributeError, RuntimeError) as error:
        report["error"] = str(error)
    return report


if __name__ == "__main__":
    print(json.dumps(probe()))
