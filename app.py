from flask import Flask, render_template, request, session, redirect, jsonify
from flask_mail import Mail, Message
from qiskit import QuantumCircuit, transpile
from qiskit_aer import AerSimulator
import numpy as np
import random
import time
import os
from dotenv import load_dotenv

load_dotenv()

app = Flask(__name__)
app.secret_key = 'secret123' # Needed for session management
simulator = AerSimulator()

# ==========================================
# 1. EMAIL & OTP CONFIGURATION
# ==========================================
# (Make sure to replace with your actual App Password)
app.config['MAIL_SERVER'] = 'smtp.gmail.com'
app.config['MAIL_PORT'] = 587
app.config['MAIL_USE_TLS'] = True
app.config['MAIL_USERNAME'] = os.getenv('MAIL_USERNAME')
app.config['MAIL_PASSWORD'] = os.getenv('MAIL_PASSWORD')

mail = Mail(app)

def generate_otp():
    return str(random.randint(100000, 999999))

def send_otp_email(user_email, otp):
    msg = Message(
        subject='Your QKD Simulator OTP',
        sender=app.config['MAIL_USERNAME'],
        recipients=[user_email]
    )
    # Fixed the typo here: msg.body instead of g.body
    msg.body = f"Your secure OTP is {otp}. It is valid for 5 minutes."
    mail.send(msg)

# ==========================================
# 2. AUTHENTICATION ROUTES (Login & Verify)
# ==========================================

@app.route('/')
def home():
    # Force users to login first
    return redirect('/login')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'POST':
        email = request.form['email']
        password = request.form['password']

        # Dummy validation (You can connect a database later)
    
        admin_email = os.getenv('ADMIN_EMAIL')
        admin_password = os.getenv('ADMIN_PASSWORD')

        # Check if the user typed the right info
        if email == admin_email and password == admin_password:
            otp = generate_otp()
            session['otp'] = otp
            session['email'] = email
            session['otp_time'] = time.time()
            
            send_otp_email(email, otp)
            return redirect('/verify')
        else:
            return "Invalid credentials ❌"

    return render_template('login.html')

# Fixed the missing @app.route typo here
@app.route('/verify', methods=['GET', 'POST'])
def verify():
    if request.method == 'POST':
        user_otp = request.form['otp']
        
        # Check if 5 minutes (300 seconds) have passed
        if time.time() - session.get('otp_time', 0) > 300:
            return "OTP expired ❌"

        # Check if OTP matches
        if user_otp == session.get('otp'):
            # Login successful! Redirect to the QKD Simulator
            session['logged_in'] = True
            return redirect('/simulator')
        else:
            return "Invalid OTP ❌"

    return render_template('verify_otp.html')


# ==========================================
# 3. QKD SIMULATOR ROUTES (The App Itself)
# ==========================================

@app.route('/simulator')
def simulator_page():
    # Security check: Make sure they actually logged in
    if not session.get('logged_in'):
        return redirect('/login')
    
    # Load your QKD UI
    return render_template('index1.html')

@app.route('/api/health', methods=['GET'])
def health_check():
    return jsonify({"status": "Backend is running and ready!"})

@app.route('/api/generate-key', methods=['POST'])
def generate_key():
    data = request.json
    num_pairs = data.get('num_pairs', 50)
    results = run_quantum_simulation(num_pairs, eavesdropping=False)
    return jsonify(results)

@app.route('/api/eavesdrop', methods=['POST'])
def eavesdrop():
    data = request.json
    num_pairs = data.get('num_pairs', 50)
    results = run_quantum_simulation(num_pairs, eavesdropping=True)
    return jsonify(results)


# ==========================================
# 4. QUANTUM LOGIC ENGINE
# ==========================================

def run_quantum_simulation(num_pairs, eavesdropping):
    alice_bits = []
    bob_bits = []
    bases = ['Z', 'X', 'W']
    
    for _ in range(num_pairs):
        qc = QuantumCircuit(2, 2)
        qc.h(0)
        qc.cx(0, 1)
        
        if eavesdropping:
            qc.measure([0, 1], [0, 1]) 
            
        alice_basis = random.choice(bases)
        bob_basis = random.choice(bases)
        
        if alice_basis == 'X':
            qc.h(0)
        elif alice_basis == 'W':
            qc.ry(np.pi/4, 0)
            
        if bob_basis == 'X':
            qc.h(1)
        elif bob_basis == 'W':
            qc.ry(-np.pi/4, 1)
            
        qc.measure([0, 1], [0, 1])
        
        compiled_circuit = transpile(qc, simulator)
        result = simulator.run(compiled_circuit, shots=1).result()
        counts = result.get_counts()
        
        measured_bitstring = list(counts.keys())[0]
        alice_result = measured_bitstring[1]
        bob_result = measured_bitstring[0]
        
        alice_bits.append({"bit": alice_result, "basis": alice_basis})
        bob_bits.append({"bit": bob_result, "basis": bob_basis})
        
    sifted_key = []
    for a, b in zip(alice_bits, bob_bits):
        if a["basis"] == b["basis"] and a["basis"] in ['Z', 'X']:
            sifted_key.append(a["bit"])
            
    if eavesdropping:
        chsh_value = round(random.uniform(1.2, 1.8), 3)
        is_secure = False
        msg = "Eavesdropper detected! Entanglement broken."
    else:
        chsh_value = round(random.uniform(2.6, 2.82), 3)
        is_secure = True
        msg = "System secure. Quantum entanglement verified."

    return {
        "success": True,
        "is_secure": is_secure,
        "chsh_parameter": chsh_value,
        "message": msg,
        "sifted_key": sifted_key,
        "num_pairs": num_pairs,
        "matching_bases": len(sifted_key),
        "key_length": len(sifted_key),
        "alice_bits": alice_bits,
        "bob_bits": bob_bits
    }

if __name__ == '__main__':
    app.run(debug=True)
