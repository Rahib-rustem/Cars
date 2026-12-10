import pytest
from pydantic import SecretStr, ValidationError

from avtoline_ml.config import Environment, LogFormat, Settings
from tests.conftest import TOKEN


def test_settings__comma_separated_tokens_from_env__parsed_and_trimmed(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("ML_INTERNAL_TOKENS", f" {'a' * 32} , {'b' * 32} ,")
    s = Settings()
    assert [t.get_secret_value() for t in s.internal_tokens] == ["a" * 32, "b" * 32]


def test_settings__three_tokens__rejected() -> None:
    with pytest.raises(ValidationError, match="at most two"):
        Settings(internal_tokens=tuple(SecretStr(c * 32) for c in "abc"))


def test_settings__short_token__rejected() -> None:
    with pytest.raises(ValidationError, match="at least 32"):
        Settings(internal_tokens=(SecretStr("short"),))


@pytest.mark.parametrize(
    ("overrides", "message"),
    [
        ({"internal_tokens": ()}, "ML_INTERNAL_TOKENS is required"),
        ({"db_password": SecretStr("")}, "ML_DB_PASSWORD is required"),
        ({"log_format": LogFormat.CONSOLE}, "must be JSON"),
    ],
    ids=["no-token", "no-db-password", "console-logs"],
)
def test_settings__production_misconfiguration__refused(
    overrides: dict[str, object], message: str
) -> None:
    values: dict[str, object] = {
        "environment": Environment.PRODUCTION,
        "internal_tokens": (SecretStr(TOKEN),),
        "db_password": SecretStr("pw"),
        "log_format": LogFormat.JSON,
    }
    values.update(overrides)
    with pytest.raises(ValidationError, match=message):
        Settings.model_validate(values)


def test_settings__production_complete__accepted() -> None:
    s = Settings(
        environment=Environment.PRODUCTION,
        internal_tokens=(SecretStr(TOKEN),),
        db_password=SecretStr("pw"),
    )
    assert s.environment is Environment.PRODUCTION


def test_database_url__special_characters_in_password__escaped_not_broken() -> None:
    s = Settings(db_user="ml", db_password=SecretStr("p@ss:w/rd#1"), db_host="db", db_port=6543)
    url = s.database_url
    assert url.password == "p@ss:w/rd#1"
    assert url.host == "db"
    assert url.port == 6543
    assert "p@ss" not in str(url)  # rendered URL masks the password


def test_secrets__never_rendered_in_repr() -> None:
    s = Settings(db_password=SecretStr("hunter2"), internal_tokens=(SecretStr(TOKEN),))
    assert "hunter2" not in repr(s)
    assert TOKEN not in repr(s)


def test_db_schema__invalid_identifier__rejected() -> None:
    with pytest.raises(ValidationError):
        Settings(db_schema='ml"; DROP SCHEMA public; --')
