import logging
import os
import re
import sys
from logging.handlers import RotatingFileHandler


def _redact_secrets(msg: str) -> str:
    msg = re.sub(r"(postgresql://[^:]+:)[^@]+(@)", r"\1***\2", msg)
    msg = re.sub(r"(Bearer\s+)[A-Za-z0-9\-_.]+", r"\1[REDACTED]", msg)
    return msg


class RedactingFormatter(logging.Formatter):
    def format(self, record: logging.LogRecord) -> str:
        formatted = super().format(record)
        return _redact_secrets(formatted)


def setup_logging():
    log_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "logs")
    os.makedirs(log_dir, exist_ok=True)
    log_path = os.path.join(log_dir, "ai-service.log")

    formatter = RedactingFormatter(
        '{"timestamp":"%(asctime)s","level":"%(levelname)s","service":"%(name)s","message":%(message)r}'
    )

    root_logger = logging.getLogger("StockSenseAI")
    root_logger.setLevel(logging.INFO)
    if not root_logger.handlers:
        stream_handler = logging.StreamHandler(sys.stdout)
        stream_handler.setFormatter(formatter)
        file_handler = RotatingFileHandler(log_path, maxBytes=5_000_000, backupCount=3)
        file_handler.setFormatter(formatter)
        root_logger.addHandler(stream_handler)
        root_logger.addHandler(file_handler)

    return root_logger


logger = setup_logging()
