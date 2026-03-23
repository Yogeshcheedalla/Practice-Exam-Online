import json
import re

def parse_questions(filename):
    # Try different encodings
    content = ""
    try:
        with open(filename, 'r', encoding='utf-8') as f:
            content = f.read()
    except UnicodeDecodeError:
        with open(filename, 'r', encoding='cp1252') as f:
            content = f.read()

    # Split by "Question #"
    raw_qs = re.split(r'Question #\d+', content)
    
    questions = []
    q_id = 1
    
    noise_patterns = [
        re.compile(r'^Most Voted$', re.I),
        re.compile(r'^Topic 1$', re.I),
        re.compile(r'^Community vote distribution$', re.I),
        re.compile(r'^[A-E]\s+\(\d+%\).*'),
        re.compile(r'^\d+%$'),
        re.compile(r'^Previous Questions$', re.I),
        re.compile(r'^Next Questions$', re.I),
        re.compile(r'^Question #\d+$', re.I)
    ]

    def is_noise(text):
        text = text.strip()
        if not text: return True
        return any(p.match(text) for p in noise_patterns)

    for raw in raw_qs:
        if not raw.strip(): continue
        
        # Clean up the text
        all_lines = [line.strip() for line in raw.strip().split('\n')]
        lines = [l for l in all_lines if not is_noise(l)]
        
        # We need to find the correct answer line
        correct_idx = -1
        for i, line in enumerate(lines):
            if line.startswith("Correct Answer:"):
                correct_idx = i
                break
                
        if correct_idx == -1:
            continue
            
        q_text_lines = []
        options = {}
        
        # Extract question vs options
        opt_regex = re.compile(r'^([A-E])\.\s+(.*)')
        
        for i in range(correct_idx):
            line = lines[i]
            match = opt_regex.match(line)
            if match:
                letter = match.group(1)
                text = match.group(2)
                options[letter] = text
            else:
                # Only add if it's not noise
                q_text_lines.append(line)
                
        q_text = " ".join(q_text_lines).strip()
        
        # Extract correct answers (e.g. "Correct Answer:A" or "Correct Answer:BC")
        ans_str = lines[correct_idx].replace("Correct Answer:", "").strip()
        correct_ans = list(ans_str)
        
        # Handle "Choose two" based on length of correct_ans
        instruction = "Choose one."
        if len(correct_ans) == 2:
            instruction = "Choose two."
        elif len(correct_ans) == 3:
            instruction = "Choose three."
            
        # Optional: capture Community vote if available as explanation
        explanation = "Correct answer is " + ", ".join(correct_ans)
        
        q_obj = {
            "id": q_id,
            "instruction": instruction,
            "question": q_text,
            "options": options,
            "correct": correct_ans,
            "explanation": explanation
        }
        
        questions.append(q_obj)
        q_id += 1

    with open('aws_cp_questions.json', 'w', encoding='utf-8') as fout:
        json.dump(questions, fout, indent=2)
        
    print(f"Parsed {len(questions)} questions from {filename}!")
    print(f"Saved to aws_cp_questions.json")

if __name__ == "__main__":
    import sys
    filename = sys.argv[1] if len(sys.argv) > 1 else "raw_questions.txt"
    parse_questions(filename)
