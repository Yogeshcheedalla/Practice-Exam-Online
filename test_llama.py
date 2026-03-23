import urllib.request
import json
import ast

url = "http://localhost:11434/api/chat"

data = {
    "model": "llama3.2:latest",
    "messages": [
        {
            "role": "system",
            "content": """You are an expert educational content creator. 
Extract the core information from the provided text and generate a high-quality practice test.

Return ONLY a valid JSON array of question objects. 
Follow this exact schema for each object:
{
  "id": number,
  "instruction": string (e.g. "Choose one." or "Select two."),
  "question": string,
  "options": {
    "A": string,
    "B": string,
    "C": string,
    "D": string
  },
  "correct": string[] (array containing letters like ["A"] or ["B", "D"]),
  "explanation": string (A detailed explanation of the correct answer and why others are incorrect)
}

Generate exactly 2 questions."""
        },
        {
            "role": "user",
            "content": "AWS (Amazon Web Services) is a comprehensive, evolving cloud computing platform provided by Amazon that includes a mixture of infrastructure as a service (IaaS), platform as a service (PaaS) and packaged software as a service (SaaS) offerings."
        }
    ],
    "format": "json",
    "stream": False,
    "options": {
        "temperature": 0.1
    }
}

req = urllib.request.Request(url, data=json.dumps(data).encode('utf-8'), headers={'Content-Type': 'application/json'})
response = urllib.request.urlopen(req)
result = json.loads(response.read().decode('utf-8'))
content = result["message"]["content"]
print("----- RAW CONTENT FROM LLAMA -----")
print(content)
print("----------------------------------")

