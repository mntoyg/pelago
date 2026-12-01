from api.repository import PostgresRepository


class RecordingCursor:
    def __init__(self, statements):
        self.statements = statements
        self.description = None

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False

    def execute(self, query, params=None):
        self.statements.append((query, params))
        self.description = ("ok",)

    def fetchall(self):
        return [{"ok": 1}]


class RecordingConnection:
    def __init__(self, statements):
        self.statements = statements

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc, tb):
        return False

    def cursor(self):
        return RecordingCursor(self.statements)


def test_repository_sets_read_only_inside_the_query_transaction(monkeypatch):
    import api.repository as repository_module

    statements = []
    connect_calls = []

    def connect(database_url, **kwargs):
        connect_calls.append((database_url, kwargs))
        return RecordingConnection(statements)

    monkeypatch.setattr(repository_module.psycopg, "connect", connect)

    assert PostgresRepository("fake-dsn").health() is True
    assert statements == [
        ("SET TRANSACTION READ ONLY", None),
        ("SELECT 1 AS ok", ()),
    ]
    assert connect_calls[0][0] == "fake-dsn"
    assert connect_calls[0][1]["connect_timeout"] == 3
    assert "options" not in connect_calls[0][1]
