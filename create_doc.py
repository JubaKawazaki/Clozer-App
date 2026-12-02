from docx import Document
from docx.shared import Pt

def create_skills_document():
    doc = Document()
    doc.add_heading('Analyse Complète des Skills et Synergies', 0)

    # Helper function for tables
    def add_table(doc, data, headers):
        table = doc.add_table(rows=1, cols=len(headers))
        table.style = 'Table Grid'
        hdr_cells = table.rows[0].cells
        for i, header in enumerate(headers):
            hdr_cells[i].text = header
        
        for row_data in data:
            row_cells = table.add_row().cells
            for i, cell_data in enumerate(row_data):
                row_cells[i].text = cell_data

    # Add content section by section
    doc.add_heading('1. Virality & Content Creation', level=1)
    doc.add_paragraph("Contexte : Création de contenu destiné à performer sur les réseaux sociaux (Instagram principalement).")
    
    headers = ['Skill', 'Contexte', 'Utilité', 'Astuce']
    skills_data = [
        ['ig-viral', 'Recherche de contenu', 'Scanne les reels performants', 'Reverse-engineer le hook'],
        ['ig-caption-writer', 'Écriture', 'Écrit la légende complète', 'Coupler avec ig-humanizer']
    ]
    add_table(doc, skills_data, headers)

    doc.add_heading('2. Vidéo & Motion', level=1)
    doc.add_paragraph("Contexte : Création de vidéos motion graphics, explainer, promo (HyperFrames).")
    
    # ... (I would continue adding sections here)

    doc.save('Analyse_des_Skills.docx')
    print('Document created successfully')

create_skills_document()
