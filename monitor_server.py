#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
Сервер для мониторинга подбора паролей Word файлов
Создает веб-интерфейс с автоматическим обновлением
"""

import http.server
import socketserver
import json
import subprocess
import os
import webbrowser
import threading
import time
from urllib.parse import urlparse, parse_qs

PORT = 8888
DOWNLOADS_DIR = os.path.expanduser("~/Downloads")

class PasswordMonitorHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed_path = urlparse(self.path)
        
        if parsed_path.path == '/check_password':
            # Проверка пароля для файла
            query_params = parse_qs(parsed_path.query)
            hash_file = query_params.get('file', [None])[0]
            
            if hash_file:
                result = self.check_password_status(hash_file)
                self.send_response(200)
                self.send_header('Content-Type', 'application/json')
                self.send_header('Access-Control-Allow-Origin', '*')
                self.end_headers()
                self.wfile.write(json.dumps(result).encode())
                return
        
        elif parsed_path.path == '/status':
            # Полный статус всех файлов
            status = self.get_all_status()
            self.send_response(200)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Access-Control-Allow-Origin', '*')
            self.end_headers()
            self.wfile.write(json.dumps(status).encode())
            return
        
        elif parsed_path.path == '/' or parsed_path.path == '/monitor.html':
            # Отдаем HTML файл
            self.path = '/monitor.html'
        
        # Стандартная обработка файлов
        return super().do_GET()
    
    def check_password_status(self, hash_file):
        """Проверяет статус подбора пароля для файла"""
        hash_path = os.path.join(DOWNLOADS_DIR, hash_file)
        
        if not os.path.exists(hash_path):
            return {"found": False, "password": None, "status": "file_not_found"}
        
        try:
            # Запускаем john --show для проверки
            result = subprocess.run(
                ['john', '--show', hash_path],
                capture_output=True,
                text=True,
                timeout=5,
                env={**os.environ, 'PATH': '/opt/homebrew/bin:/opt/homebrew/Cellar/john-jumbo/1.9.0_1/share/john:' + os.environ.get('PATH', '')}
            )
            
            output = result.stdout.strip()
            
            if '1 password hash cracked' in output:
                # Пароль найден, извлекаем его
                lines = output.split('\n')
                for line in lines:
                    if ':' in line and not line.startswith('0 password') and not line.startswith('1 password'):
                        parts = line.split(':')
                        if len(parts) >= 2:
                            password = parts[1].strip()
                            return {"found": True, "password": password, "status": "found"}
            
            return {"found": False, "password": None, "status": "searching"}
            
        except Exception as e:
            return {"found": False, "password": None, "status": f"error: {str(e)}"}
    
    def get_all_status(self):
        """Получает статус всех отслеживаемых файлов"""
        files = [
            {"hashFile": "word_hash_Put_k_samozachetu_2.txt", "name": "Put_k_samozachetu_2.docx"},
            {"hashFile": "word_hash_Put_k_samozachetu_5.txt", "name": "Put_k_samozachetu_5.docx"},
            {"hashFile": "word_hash_Put_k_samozachetu_4.txt", "name": "Put_k_samozachetu_4.docx"}
        ]
        
        status = {
            "files": [],
            "total": len(files),
            "found": 0,
            "inProgress": 0
        }
        
        for file_info in files:
            file_status = self.check_password_status(file_info["hashFile"])
            file_status["name"] = file_info["name"]
            file_status["hashFile"] = file_info["hashFile"]
            
            # Добавляем информацию о процессе
            if not file_status["found"]:
                hash_file = file_info["hashFile"]
                # Подсчитываем процессы
                try:
                    result = subprocess.run(
                        ['pgrep', '-f', f'john.*{hash_file}'],
                        capture_output=True,
                        text=True,
                        timeout=2
                    )
                    process_count = len([p for p in result.stdout.strip().split('\n') if p]) if result.stdout.strip() else 0
                    file_status["processes"] = process_count
                except:
                    file_status["processes"] = 0
                
                # Определяем количество ядер из команд процессов
                try:
                    result = subprocess.run(
                        ['ps', 'aux'],
                        capture_output=True,
                        text=True,
                        timeout=2
                    )
                    lines = [l for l in result.stdout.split('\n') if hash_file in l and '--fork=' in l]
                    if lines:
                        import re
                        fork_match = re.search(r'--fork=(\d+)', lines[0])
                        if fork_match:
                            file_status["cores"] = fork_match.group(1)
                        else:
                            file_status["cores"] = "?"
                    else:
                        file_status["cores"] = "?"
                except:
                    file_status["cores"] = "?"
                
                # Время работы (упрощенно)
                file_status["time"] = "?"
            else:
                file_status["processes"] = 0
                file_status["cores"] = "-"
                file_status["time"] = "-"
            
            status["files"].append(file_status)
            
            if file_status["found"]:
                status["found"] += 1
            else:
                status["inProgress"] += 1
        
        return status

def open_browser():
    """Открывает браузер через несколько секунд"""
    time.sleep(2)
    webbrowser.open(f'http://localhost:{PORT}/monitor.html')

def start_server():
    """Запускает веб-сервер"""
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    with socketserver.TCPServer(("", PORT), PasswordMonitorHandler) as httpd:
        print(f"🚀 Сервер запущен на http://localhost:{PORT}")
        print(f"📱 Откройте браузер: http://localhost:{PORT}/monitor.html")
        
        # Открываем браузер в отдельном потоке
        browser_thread = threading.Thread(target=open_browser)
        browser_thread.daemon = True
        browser_thread.start()
        
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n🛑 Сервер остановлен")

if __name__ == "__main__":
    start_server()

