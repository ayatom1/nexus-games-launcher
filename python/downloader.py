import os
import math
import time
import requests
import threading
import os
import time
import requests
import threading
from bs4 import BeautifulSoup
from urllib.parse import urlparse, unquote

class Downloader:
    def __init__(self):
        self.active_download = None
        self.download_thread = None
        self.should_cancel = False
        self.is_paused = False
        self.current_download_id = 0 # Unique ID for session
        self.lock = threading.Lock()
        self.queue = [] # [{url, path, name, id, ...}]
        self.status = {
            "status": "idle", # idle, downloading, error, complete, paused
            "progress": 0,
            "speed": 0,
            "size": "0 MB",
            "filename": "",
            "message": ""
        }

    def _reset_status(self):
        self.status = {
            "status": "idle",
            "progress": 0,
            "speed": 0,
            "size": "0 MB",
            "msg": ""
        }

    def start_download(self, url, install_path, name=None):
        if self.active_download:
            # If busy, add to queue instead of cancelling (new requirement)
            return self.add_to_queue({"url": url, "path": install_path, "name": name or "Pending Game"})
        
        self.should_cancel = False
        self.is_paused = False
        self.active_download = url
        self.current_download_id += 1 # New Session
        current_id = self.current_download_id
        
        self.status["status"] = "downloading"
        self.status["message"] = "Initializing..."
        
        self.download_thread = threading.Thread(target=self._download_task, args=(url, install_path, current_id))
        self.download_thread.start()
        
        return {"success": True, "id": current_id}

    def pause_download(self):
        with self.lock:
            if self.status["status"] == "downloading":
                self.is_paused = True
                self.status["status"] = "paused"
                self.status["message"] = "Download paused."
                return {"success": True}
            return {"error": "No active download to pause"}

    def resume_download(self):
        with self.lock:
            if self.is_paused:
                self.is_paused = False
                self.status["status"] = "downloading"
                self.status["message"] = "Resuming..."
                return {"success": True}
            return {"error": "Download is not paused"}

    def add_to_queue(self, data):
        with self.lock:
            download_id = int(time.time() * 1000)
            item = {
                "id": download_id,
                "url": data.get('url'),
                "path": data.get('path'),
                "name": data.get('name', 'Unknown Game'),
                "status": "queued"
            }
            self.queue.append(item)
            
            # If nothing is downloading, start this one
            if not self.active_download:
                # We need to start it after releasing the lock or in a way that doesn't deadlock
                # For simplicity, if we were totally idle, we handle it here
                threading.Timer(0.1, self._process_queue).start()
                
            return {"success": True, "id": download_id, "message": "Added to queue"}

    def get_queue(self):
        return self.queue

    def remove_from_queue(self, download_id):
        with self.lock:
            self.queue = [item for item in self.queue if item["id"] != download_id]
            return {"success": True}

    def _process_queue(self):
        with self.lock:
            if self.active_download or not self.queue:
                return
            
            next_item = self.queue.pop(0)
            self.start_download(next_item["url"], next_item["path"])

    def cancel_download(self):
        if self.status["status"] == "downloading" or self.active_download:
            self.should_cancel = True
            self.current_download_id += 1 # Invalidate current ID immediately
            self.status["status"] = "cancelled"
            self.status["message"] = "Download cancelled."
            self.active_download = None
            return {"success": True}
        return {"error": "No active download"}

    def get_status(self):
        return self.status

    def _download_gofile(self, url, install_path, download_id):
        if download_id != self.current_download_id: return
        self.status["message"] = "Processing Gofile link..."
        
        # Gofile uses Cloudflare protection and heavy JavaScript
        # Automated downloads are very difficult without a real browser
        # Best approach: Inform user to download manually
        
        error_msg = (
            "Gofile requires manual download. "
            "Please:\n"
            "1. Open the link in your browser\n"
            "2. Click the Download button\n"
            "3. Save the file to your game installation folder\n\n"
            f"Link: {url}"
        )
        
        if download_id == self.current_download_id:
            self.status["status"] = "error"
            self.status["message"] = error_msg
        
        raise Exception(error_msg)




    def _download_1fichier(self, url, install_path, download_id):
        if download_id != self.current_download_id: return
        self.status["message"] = "Processing 1fichier..."
        try:
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.5',
                'Referer': url
            }
            s = requests.Session()
            
            # Step 1: GET Landing Page
            r = s.get(url, headers=headers, timeout=30)
            
            # Check if it's already a direct download
            if 'text/html' not in r.headers.get('Content-Type', ''):
                self._download_generic(url, install_path)
                return

            soup = BeautifulSoup(r.content, 'html.parser')
            
            # Strategy 1: Look for direct download link (sometimes 1fichier shows it immediately)
            if self._find_and_download_1fichier_link(soup, install_path, download_id):
                return
            
            # Strategy 2: Look for any form (1fichier usually has one main form)
            forms = soup.find_all('form')
            if forms:
                self.status["message"] = "Submitting 1fichier form..."
                # Try the first form (usually the download form)
                form = forms[0]
                
                post_data = {}
                for input_tag in form.find_all('input'):
                    if input_tag.get('name'):
                        post_data[input_tag['name']] = input_tag.get('value', '')
                
                # Get form action
                action = form.get('action')
                post_url = action if action and action.startswith('http') else url
                if action and not action.startswith('http'):
                    from urllib.parse import urljoin
                    post_url = urljoin(url, action)

                # Submit form
                r_post = s.post(post_url, data=post_data, headers=headers, timeout=30)
                soup_post = BeautifulSoup(r_post.content, 'html.parser')
                
                # Try to find download link in response
                if self._find_and_download_1fichier_link(soup_post, install_path, download_id):
                    return
            
            # Strategy 3: Look for any direct download links in the page
            for a in soup.find_all('a', href=True):
                href = a['href']
                # 1fichier direct links often contain specific patterns
                if any(pattern in href for pattern in ['/en/download/', '/fr/download/', 'cdn-', '.1fichier.com/c']):
                    self.status["message"] = "Found potential download link..."
                    self._download_generic(href, install_path, download_id=download_id)
                    return
            
            # Strategy 4: Fallback to smart scrape
            self.status["message"] = "Trying alternative download method..."
            if self._smart_scrape_and_download(url, install_path, download_id):
                return
            
            raise Exception("Could not find download link on 1fichier. The file may require premium access or have a waiting timer.")

        except Exception as e:
            if download_id == self.current_download_id:
                self.status["status"] = "error"
                self.status["message"] = f"1fichier download failed: {str(e)}"
            print(f"Error in _download_1fichier: {e}")
            raise e

    def _find_and_download_1fichier_link(self, soup, install_path, download_id):
        """Find and download the actual file link from 1fichier page"""
        if download_id != self.current_download_id: return False # Stop

        # 1. Link with class 'ok' (Best bet - official download button)
        link = soup.find('a', class_='ok')
        if link and link.get('href'):
            self._download_generic(link['href'], install_path, download_id=download_id)
            return True
        
        # 2. Button with class 'btn-general' (alternative 1fichier button)
        link = soup.find('a', class_='btn-general')
        if link and link.get('href'):
            self._download_generic(link['href'], install_path, download_id=download_id)
            return True
             
        # 3. Link containing specific text
        for a in soup.find_all('a', href=True):
            text = a.get_text().lower().strip()
            href = a['href']
            
            # Check for download-related text
            if any(keyword in text for keyword in ["click here to download", "cliquez ici", "télécharger", "download the file"]):
                self._download_generic(href, install_path, download_id=download_id)
                return True
            
            # Check for direct file URLs (1fichier CDN patterns)
            if any(pattern in href for pattern in ['cdn-', '/c/', '/en/download/', '/fr/download/']):
                # Make sure it's not just a page link
                if not href.endswith('.html') and 'javascript:' not in href:
                    self._download_generic(href, install_path, download_id=download_id)
                    return True
        
        return False


    def _smart_scrape_and_download(self, url, install_path, download_id):
        """
        Attempts to find a download button/link in an HTML page
        """
        if download_id != self.current_download_id: return False
        try:
            headers = {'User-Agent': 'Mozilla/5.0'}
            r = requests.get(url, headers=headers, stream=True)
            
            # If it's already a binary/stream (not HTML), download it directly
            content_type = r.headers.get('Content-Type', '')
            if 'text/html' not in content_type:
                r.close() # Close and restart in generic
                self._download_generic(url, install_path, download_id=download_id)
                return True

            # It is HTML, let's parse
            soup = BeautifulSoup(r.content, 'html.parser')
            
            # Common patterns for download buttons
            candidates = []
            
            # 1. Elements with 'download' attribute
            for a in soup.find_all('a', href=True):
                if a.has_attr('download') or 'download' in a.get('class', []) or 'download' in a.get('id', ''):
                    candidates.append(a['href'])
                
            # 2. Buttons/Links with keywords
            keywords = ['download', 'get link', 'start', 'télécharger', 'continue']
            for btn in soup.find_all(['a', 'button'], string=lambda t: t and any(k in t.lower() for k in keywords)):
                if btn.name == 'a' and btn.has_attr('href'):
                    candidates.append(btn['href'])

            if candidates:
                # Try the first looking candidate
                # Resolve relative URLs
                from urllib.parse import urljoin
                target = urljoin(url, candidates[0])
                self._download_generic(target, install_path, download_id=download_id)
                return True
            
            return False

        except Exception as e:
            print(f"Smart Scrape failed: {e}")
            return False

    def _download_task(self, url, install_path, download_id):
        try:
            if download_id != self.current_download_id: return

            # Determine Strategy
            if "mega.nz" in url:
                self._download_mega(url, install_path, download_id)
            elif "mediafire.com" in url:
                self._download_mediafire(url, install_path, download_id)
            elif "gofile.io" in url:
                self._download_gofile(url, install_path, download_id)
            elif "1fichier.com" in url:
                self._download_1fichier(url, install_path, download_id)
            elif "rootz.so" in url or "lootz.so" in url:
                self._download_rootz(url, install_path, download_id)
            elif "pixeldrain.com" in url:
                self._download_pixeldrain(url, install_path, download_id)
            else:
                # Try generic
                try:
                    self._download_generic(url, install_path, download_id=download_id)
                except Exception as gen_err:
                     if not self._smart_scrape_and_download(url, install_path, download_id):
                         raise gen_err
        except Exception as e:
            if download_id == self.current_download_id:
                self.status["status"] = "error"
                self.status["message"] = str(e)
            print(f"Download Error: {e}")
        finally:
            if download_id == self.current_download_id:
                 self.active_download = None
                 # Process next in queue
                 self._process_queue()

    def _download_pixeldrain(self, url, install_path, download_id):
        if download_id != self.current_download_id: return
        self.status["message"] = "Processing Pixeldrain..."
        try:
            # Pixeldrain URL format: https://pixeldrain.com/u/ID
            # API format: https://pixeldrain.com/api/file/ID
            
            file_id = None
            if '/u/' in url:
                file_id = url.split('/u/')[-1].split('/')[0]
            elif '/l/' in url: # Lists (not supported yet, but just in case)
                raise Exception("Pixeldrain lists not supported, use single file link.")
            
            if file_id:
                direct_url = f"https://pixeldrain.com/api/file/{file_id}"
                self.status["message"] = "Downloading from Pixeldrain API..."
                self._download_generic(direct_url, install_path, download_id=download_id)
                return

            # Fallback: Smart Scrape
            if not self._smart_scrape_and_download(url, install_path, download_id):
                raise Exception("Could not resolve Pixeldrain link.")

        except Exception as e:
            if download_id == self.current_download_id:
                self.status["status"] = "error"
                self.status["message"] = f"Pixeldrain Error: {str(e)}"
            raise e

    def _download_rootz(self, url, install_path, download_id):
        if download_id != self.current_download_id: return
        
        # Rootz uses heavy JavaScript that doesn't work reliably in headless browsers
        error_msg = (
            "Rootz.so requires manual download.\n\n"
            "Please:\n"
            "1. Open this link in your browser: " + url + "\n"
            "2. Wait for the page to load\n"
            "3. Click the 'Download' button\n"
            "4. Save the file to your game installation folder"
        )
        
        if download_id == self.current_download_id:
            self.status["status"] = "error"
            self.status["message"] = error_msg
        
        raise Exception(error_msg)

    def _format_size(self, size_bytes):
        if size_bytes == 0: return "0 B"
        size_name = ("B", "KB", "MB", "GB", "TB")
        i = int(math.floor(math.log(size_bytes, 1024)))
        p = math.pow(1024, i)
        s = round(size_bytes / p, 2)
        return "%s %s" % (s, size_name[i])

    def _download_generic(self, url, install_path, filename=None, download_id=None):
        if download_id and download_id != self.current_download_id: return
        try:
            headers = {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
            
            with requests.get(url, stream=True, headers=headers) as r:
                r.raise_for_status()
                
                # Check current ID again
                if download_id and download_id != self.current_download_id: return

                # Check if it's HTML (Login page/Landing page) instead of file
                content_type = r.headers.get('Content-Type', '').lower()
                if 'text/html' in content_type:
                    raise Exception("Not a direct file link (HTML detected)")

                # Try to get filename from headers if not provided
                if not filename:
                    if "Content-Disposition" in r.headers:
                        import re
                        fname = re.findall("filename=(.+)", r.headers["Content-Disposition"])
                        if fname:
                            filename = fname[0].replace('"', '').replace("'", "")
                    
                    if not filename:
                        filename = os.path.basename(urlparse(url).path)
                        if not filename: filename = "game_download.zip"

                full_path = os.path.join(install_path, filename)
                total_length = r.headers.get('content-length')
                
                if download_id and download_id == self.current_download_id:
                     self.status["filename"] = filename
                
                if total_length is None: # no content length header
                    with open(full_path, 'wb') as f:
                        for chunk in r.iter_content(chunk_size=8192):
                            if self.should_cancel or (download_id and download_id != self.current_download_id):
                                f.close()
                                try: os.remove(full_path)
                                except: pass
                                return
                            if chunk:
                                # Handle Pause
                                while self.is_paused:
                                    if self.should_cancel or (download_id and download_id != self.current_download_id):
                                        break
                                    time.sleep(1)
                                f.write(chunk)
                else:
                    dl = 0
                    total_length = int(total_length)
                    start_time = time.time()
                    
                    with open(full_path, 'wb') as f:
                        for chunk in r.iter_content(chunk_size=8192):
                            if self.should_cancel or (download_id and download_id != self.current_download_id):
                                f.close()
                                try: os.remove(full_path)
                                except: pass
                                return
                            
                            # Handle Pause
                            while self.is_paused:
                                if self.should_cancel or (download_id and download_id != self.current_download_id):
                                    break
                                time.sleep(1)

                            if chunk:
                                dl += len(chunk)
                                f.write(chunk)
                                
                                # Update Stats Checks
                                if download_id and download_id != self.current_download_id: return
                                
                                done = int(50 * dl / total_length)
                                self.status["progress"] = int(100 * dl / total_length)
                                self.status["size"] = f"{self._format_size(dl)} / {self._format_size(total_length)}"
                                
                                # Speed calc
                                elapsed = time.time() - start_time
                                if elapsed > 0:
                                    speed = dl / elapsed # bytes per sec
                                    self.status["speed"] = f"{self._format_size(speed)}/s"

            if download_id and download_id == self.current_download_id:
                self.status["status"] = "complete"
                self.status["message"] = "Download Finished!"
            
        except Exception as e:
            raise e

    def _download_mediafire(self, url, install_path, download_id):
        if download_id != self.current_download_id: return
        self.status["message"] = "Resolving Mediafire link..."
        try:
            headers = {'User-Agent': 'Mozilla/5.0'}
            response = requests.get(url, headers=headers)
            soup = BeautifulSoup(response.content, 'html.parser')
            
            # Mediafire usually has a button with id 'downloadButton' or class containing 'download_link'
            download_btn = soup.find(id='downloadButton')
            if download_btn:
                direct_link = download_btn.get('href')
                self._download_generic(direct_link, install_path, download_id=download_id)
            else:
                raise Exception("Could not find Mediafire download button")
        except Exception as e:
            raise e

    def _download_mega(self, url, install_path, download_id):
        if download_id != self.current_download_id: return
        
        # Mega.py library has known bugs that prevent reliable automated downloads
        error_msg = (
            "Mega.nz requires manual download due to library limitations.\n\n"
            "Please:\n"
            "1. Open this link in your browser: " + url + "\n"
            "2. Click 'Download' or 'Save to my computer'\n"
            "3. Save the file to your game installation folder\n\n"
            "Alternative: Use MegaDownloader or JDownloader for automated Mega downloads."
        )
        
        if download_id == self.current_download_id:
            self.status["status"] = "error"
            self.status["message"] = error_msg
        
        raise Exception(error_msg)

    def _monitor_file_progress(self, filepath, total_size, download_id):
        """Monitors file size growth for blocking downloaders"""
        while total_size > 0:
            if download_id != self.current_download_id: break # Stop monitoring if ID changed

            if os.path.exists(filepath):
                try:
                    current_size = os.path.getsize(filepath)
                except OSError:
                    time.sleep(0.5)
                    continue
                
                if download_id == self.current_download_id:
                    # Update Stats
                    self.status["progress"] = int(100 * current_size / total_size)
                    self.status["size"] = f"{self._format_size(current_size)} / {self._format_size(total_size)}"
                
                if current_size >= total_size:
                    break
            time.sleep(1)

downloader_instance = Downloader()
