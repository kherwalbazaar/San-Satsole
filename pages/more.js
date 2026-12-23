// The old "More" page is now the Admin section.
export default function MoreRedirect() {
  return null
}

export async function getServerSideProps() {
  return {
    redirect: {
      destination: '/admin',
      permanent: false,
    },
  }
}
