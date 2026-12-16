"""Streaming CSV export does not materialise the whole table."""

from datetime import datetime, timezone
from types import SimpleNamespace

from app.api.import_export import _csv_stream


class _FakeScalars:
    def __init__(self, records):
        self._records = records

    async def __aiter__(self):
        for record in self._records:
            yield record


class _FakeResult:
    def __init__(self, records):
        self._records = records

    def scalars(self):
        return _FakeScalars(self._records)


class _FakeSession:
    def __init__(self, records):
        self._records = records

    async def stream(self, _statement):
        return _FakeResult(self._records)


async def test_csv_stream_yields_header_then_rows():
    record = SimpleNamespace(
        gene_name="FTO",
        snp_id="rs9939609",
        genotype="AT",
        effect_score=0.85,
        trait_description="obesity risk",
        created_at=datetime(2026, 1, 1, tzinfo=timezone.utc),
    )

    chunks = [chunk async for chunk in _csv_stream(_FakeSession([record]), "genomic", "u1")]
    body = "".join(chunks)

    assert body.splitlines()[0].startswith("gene_name,snp_id,genotype")
    assert "FTO,rs9939609,AT" in body
    assert len(chunks) == 2
