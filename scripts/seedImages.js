import { supabaseAdmin } from "./client.js";
import { readFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const pcImages = [
  { model: 'Surface Laptop Go 2', file: 'surface-laptop-go-2.png' },
  { model: 'IdeaPad Slim 370i', file: 'ideapad-slim-370i.png' },
  { model: 'Spectre x360 14', file: 'spectre-x360-14.png' },
  { model: 'dynabook C7', file: 'dynabook-c7.png' },
  { model: 'TUF Dash F15', file: 'tuf-dash-f15.png' },
]

async function seedStorage() {
  for (const { model, file } of pcImages) {
    const imagePath = join(__dirname, '/images', file)
    
    if (!existsSync(imagePath)) {
      console.error(`Image not found: ${imagePath}`)
      continue
    }
    
    const imageBuffer = readFileSync(imagePath)
    
    const { error: uploadError } = await supabaseAdmin.storage
      .from('pc-images')
      .upload(file, imageBuffer, {
        contentType: 'image/jpeg',
        upsert: true
      })
    
    if (uploadError) {
      console.error(`Failed to upload ${file}:`, uploadError)
      continue
    }
    
    // pc_modelsテーブルのimage_pathに適切な画像を挿入
    const { error: updateError } = await supabaseAdmin
      .from('pc_models')
      .update({ image_path: file })
      .eq('model_name', model)
    
    if (updateError) {
      console.error(`Failed to update ${model}:`, updateError)
    } else {
      console.log(`✓ ${model} image seeded`)
    }
  }
}

seedStorage().then(() => console.log('Storage seeding completed'))