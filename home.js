// The taste profile section on the home page: examples, or their own once they've signed up.
if (Taste.st.member) {
  document.getElementById('taste-title').textContent = 'Your taste profile';
  document.getElementById('homeText').textContent = 'Saved to your account. Rate what you drink and it keeps learning.';
  const go = document.getElementById('homeGo');
  go.href = 'profile.html';
  go.firstElementChild.textContent = 'Open my profile';
}
Account.profileCard(document.getElementById('homeCard'), Taste.st.member);
