import os
from pathlib import Path
from urllib.parse import quote_plus

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy import text

load_dotenv(Path(__file__).resolve().parents[2] / ".env")
from sqlalchemy.orm import declarative_base, sessionmaker

MYSQL_HOST = os.getenv("MYSQL_HOST", "localhost")
MYSQL_PORT = os.getenv("MYSQL_PORT", "3306")
MYSQL_USER = os.getenv("MYSQL_USER", "root")
MYSQL_PASSWORD = os.getenv("MYSQL_PASSWORD", "")
MYSQL_DATABASE = os.getenv("MYSQL_DATABASE", "ev_showroom")

mysql_url = (
    f"mysql+pymysql://{MYSQL_USER}:{quote_plus(MYSQL_PASSWORD)}@"
    f"{MYSQL_HOST}:{MYSQL_PORT}/{MYSQL_DATABASE}?connect_timeout=3"
)
mysql_server_url = (
    f"mysql+pymysql://{MYSQL_USER}:{quote_plus(MYSQL_PASSWORD)}@"
    f"{MYSQL_HOST}:{MYSQL_PORT}/?connect_timeout=3"
)

sqlite_path = Path(__file__).resolve().parents[2] / "ev_showroom.db"
sqlite_url = f"sqlite:///{sqlite_path}"

engine = None
database_url = os.getenv("DATABASE_URL")

if database_url:
    engine = create_engine(database_url, pool_pre_ping=True)
elif os.getenv("MYSQL_CONFIGURED", "0") == "1":
    try:
        server_engine = create_engine(mysql_server_url, pool_pre_ping=True)
        with server_engine.connect() as connection:
            connection.execute(text(
                f"CREATE DATABASE IF NOT EXISTS `{MYSQL_DATABASE}` "
                "CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci"
            ))
            connection.commit()
        server_engine.dispose()
        test_engine = create_engine(mysql_url, pool_pre_ping=True)
        with test_engine.connect():
            engine = test_engine
            database_url = mysql_url
    except Exception:
        engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
        database_url = sqlite_url
else:
    engine = create_engine(sqlite_url, connect_args={"check_same_thread": False})
    database_url = sqlite_url

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
