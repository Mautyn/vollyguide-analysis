import unittest
from unittest.mock import Mock
from diagnostics import probe


class ProbeTest(unittest.TestCase):
    def test_missing(self):
        result = probe(Mock(side_effect=OSError()))
        self.assertTrue(result["error"])
        self.assertEqual(result["devices"], [])

    def test_error(self):
        driver = Mock()
        driver.cuInit.return_value = 100
        self.assertIn("100", probe(lambda: driver)["error"])

    def test_device(self):
        driver = Mock()
        driver.cuInit.return_value = 0

        def write(pointer, value):
            pointer._obj.value = value
            return 0

        driver.cuDeviceGetCount.side_effect = lambda p: write(p, 1)
        driver.cuDeviceGet.side_effect = lambda p, i: write(p, i)
        driver.cuDeviceTotalMem_v2.side_effect = lambda p, d: write(p, 8 << 30)

        def name(buffer, size, device):
            buffer.value = b"GPU test"
            return 0

        driver.cuDeviceGetName.side_effect = name
        result = probe(lambda: driver)
        self.assertEqual(result["devices"], [{"name": "GPU test", "mib": 8192}])
        self.assertIsNone(result["error"])
