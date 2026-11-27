import os
from pathlib import Path
from dotenv import load_dotenv
from sqlalchemy import create_engine, event
from sqlalchemy.orm import declarative_base, sessionmaker

ROOT = Path(__file__).resolve().parent
load_dotenv(ROOT / '.env')
url = os.getenv('DATABASE_URL', f"sqlite:///{(ROOT / 'chefcontrol.db').as_posix()}")
url = url.replace('postgresql://', 'postgresql+psycopg://', 1)
engine = create_engine(url, pool_pre_ping=True, connect_args={'check_same_thread': False} if url.startswith('sqlite:') else {})
if url.startswith('sqlite:'):
    @event.listens_for(engine, 'connect')
    def enable_foreign_keys(connection, _):
        connection.execute('PRAGMA foreign_keys=ON')
        connection.isolation_level = None
    @event.listens_for(engine, 'begin')
    def begin_transaction(connection):
        # Serializes local writes, including stock checks, across connections.
        connection.exec_driver_sql('BEGIN IMMEDIATE')
Base = declarative_base()
SessionLocal = sessionmaker(bind=engine)

def get_db():
    with SessionLocal() as session:
        yield session
