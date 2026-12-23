"""Execute localmente (Python 3). Não envie a saída inteira ao usuário.
Apenas o código privado de conexão; a instrução SQL vai ao D1 do operador."""
import secrets, hashlib, uuid
token=secrets.token_urlsafe(32)
account=uuid.uuid4().hex
digest=hashlib.sha256(token.encode()).hexdigest()
print("Conta:",account)
print("Código privado (enviar somente ao destinatário):",token)
print("SQL de criação (executar no console D1):")
print(f"INSERT INTO accounts23(id,token_hash) VALUES('{account}','{digest}');")
print("SQL de revogação (desativa todos os envios):")
print(f"UPDATE accounts23 SET enabled=0 WHERE id='{account}';")
print("SQL de exclusão dos metadados (cascata; somente após confirmação):")
print(f"DELETE FROM accounts23 WHERE id='{account}';")
