import bcrypt from 'bcryptjs';

const testPassword = 'dTook4Xz';

async function test() {
  const hash = await bcrypt.hash(testPassword, 12);
  console.log('Password:', testPassword);
  console.log('Hash:', hash);
  
  const isValid = await bcrypt.compare(testPassword, hash);
  console.log('Validation:', isValid);
}

test();
